package com.flowmaster.service;

import com.flowmaster.model.Job;
import com.flowmaster.model.JobExecutionLog;
import com.flowmaster.model.JobStatus;
import com.flowmaster.repository.JobExecutionLogRepository;
import com.flowmaster.repository.JobRepository;
import com.flowmaster.websocket.JobStatusBroadcaster;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Recover;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class JobService {
    private final JobRepository jobRepository;
    private final JobExecutionLogRepository logRepository;
    private final DagExecutorService dagExecutor;
    private final JobStatusBroadcaster broadcaster;

    @Retryable(
        retryFor = RuntimeException.class,
        maxAttemptsExpression = "#{#job.maxRetries > 0 ? #job.maxRetries : 1}",
        backoff = @Backoff(delay = 2000, multiplier = 2.0)
    )
    public void executeJob(Job job) {
        int attempt = job.getRetryCount() + 1;
        if (attempt > 1) {
            updateStatus(job, JobStatus.RETRYING);
        }

        updateStatus(job, JobStatus.RUNNING);
        long start = System.currentTimeMillis();

        JobExecutionLog executionLog = JobExecutionLog.builder()
                .jobId(job.getId())
                .jobName(job.getName())
                .status(JobStatus.RUNNING)
                .startedAt(LocalDateTime.now())
                .attemptNumber(attempt)
                .triggeredBy("CRON")
                .build();

        try {
            String output = simulateJobExecution(job);

            long duration = System.currentTimeMillis() - start;
            executionLog.setStatus(JobStatus.SUCCESS);
            executionLog.setCompletedAt(LocalDateTime.now());
            executionLog.setDurationMs(duration);
            executionLog.setLogOutput(output);

            job.setLastRunAt(LocalDateTime.now());
            job.setLastDurationMs(duration);
            job.setRetryCount(0);
            updateStatus(job, JobStatus.SUCCESS);
        } catch (Exception e) {
            long duration = System.currentTimeMillis() - start;
            executionLog.setStatus(JobStatus.FAILED);
            executionLog.setCompletedAt(LocalDateTime.now());
            executionLog.setDurationMs(duration);
            executionLog.setLogOutput("ABEND: " + e.getMessage());
            job.setRetryCount(attempt);
            updateStatus(job, JobStatus.RETRYING);
            throw new RuntimeException(e.getMessage(), e);
        } finally {
            logRepository.save(executionLog);
        }
    }

    @Recover
    public void onExhaustedRetries(RuntimeException e, Job job) {
        log.error("Job {} exhausted all retries. Marking FAILED.", job.getName());
        updateStatus(job, JobStatus.FAILED);
    }

    private String simulateJobExecution(Job job) throws Exception {
        // Simulate processing time 1–5 seconds
        Thread.sleep((long) (Math.random() * 4000) + 1000);

        // 10% chance of simulated failure for demo realism
        if (Math.random() < 0.10) {
            throw new RuntimeException("ABEND S0C7 — simulated program exception in " + job.getCommand());
        }

        return String.format(
            "[%s] JOB %s STARTED%n" +
            "[%s] EXECUTING: %s%n" +
            "[%s] STEP001 STARTED — RC=0000%n" +
            "[%s] RECORDS PROCESSED: %d%n" +
            "[%s] STEP001 ENDED — RC=0000%n" +
            "[%s] JOB %s COMPLETED SUCCESSFULLY",
            LocalDateTime.now(), job.getName(),
            LocalDateTime.now(), job.getCommand(),
            LocalDateTime.now(),
            LocalDateTime.now(), (int) (Math.random() * 50000) + 1000,
            LocalDateTime.now(),
            LocalDateTime.now(), job.getName()
        );
    }

    public void updateStatus(Job job, JobStatus status) {
        job.setStatus(status);
        jobRepository.save(job);
        broadcaster.broadcast(job);
    }

    public List<Job> getAllJobsInExecutionOrder() {
        List<Job> all = jobRepository.findAll();
        try {
            return dagExecutor.computeExecutionOrder(all);
        } catch (IllegalStateException e) {
            return all;
        }
    }

    public void executeJobById(Long id, String triggerType) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + id));
        executeJobByName(job.getName(), triggerType);
    }

    public void executeJobByName(String name, String triggerType) {
        Job job = jobRepository.findByName(name)
                .orElseThrow(() -> new IllegalArgumentException("Job not found: " + name));
        if (!job.isActive()) {
            updateStatus(job, JobStatus.PAUSED);
            return;
        }
        try {
            executeJob(job);
        } catch (RuntimeException ex) {
            log.warn("Execution failed for {} triggered by {}: {}", name, triggerType, ex.getMessage());
        }
    }

    public void runGroupInDagOrder(String group) {
        List<Job> groupJobs = jobRepository.findByJobGroup(group);
        List<Job> ordered = dagExecutor.computeExecutionOrder(groupJobs);
        for (Job job : ordered) {
            if (!job.isActive()) {
                updateStatus(job, JobStatus.PAUSED);
                continue;
            }

            List<Job> current = new ArrayList<>(jobRepository.findAll());
            if (!dagExecutor.areDependenciesMet(job, current)) {
                updateStatus(job, JobStatus.WAITING);
                continue;
            }

            try {
                executeJob(job);
                Thread.sleep(1000);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                return;
            } catch (RuntimeException ex) {
                log.warn("Group execution failed for job {}: {}", job.getName(), ex.getMessage());
            }
        }
    }

    public void executeFullPipeline() {
        List<Job> dagOrder = dagExecutor.computeExecutionOrder(jobRepository.findAll());
        for (Job job : dagOrder) {
            if (!job.isActive()) {
                updateStatus(job, JobStatus.PAUSED);
                continue;
            }

            List<Job> currentJobs = jobRepository.findAll();
            if (!dagExecutor.areDependenciesMet(job, currentJobs)) {
                updateStatus(job, JobStatus.WAITING);
                continue;
            }

            try {
                executeJob(job);
                Thread.sleep(1000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            } catch (RuntimeException ex) {
                log.warn("Pipeline execution failed for {}: {}", job.getName(), ex.getMessage());
                updateStatus(job, JobStatus.FAILED);
            }
        }
    }
}
