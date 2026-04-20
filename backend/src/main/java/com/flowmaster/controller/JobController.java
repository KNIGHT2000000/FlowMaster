package com.flowmaster.controller;

import com.flowmaster.dto.JobRequest;
import com.flowmaster.dto.JobResponse;
import com.flowmaster.model.Job;
import com.flowmaster.model.JobExecutionLog;
import com.flowmaster.model.JobStatus;
import com.flowmaster.repository.JobExecutionLogRepository;
import com.flowmaster.repository.JobRepository;
import com.flowmaster.service.DagExecutorService;
import com.flowmaster.service.JclParserService;
import com.flowmaster.service.JobSchedulerService;
import com.flowmaster.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/jobs")
@RequiredArgsConstructor
public class JobController {

    private final JobService jobService;
    private final JobRepository jobRepository;
    private final JobExecutionLogRepository logRepository;
    private final JobSchedulerService schedulerService;
    private final JclParserService jclParserService;
    private final DagExecutorService dagExecutorService;

    @GetMapping
    public ResponseEntity<List<JobResponse>> getAllJobs() {
        List<Job> jobs = jobService.getAllJobsInExecutionOrder();
        return ResponseEntity.ok(jobs.stream().map(JobResponse::from).collect(Collectors.toList()));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<JobResponse> createJob(@RequestBody JobRequest req) {
        if (jobRepository.findByName(req.getName()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Job name already exists: " + req.getName());
        }

        validateDependencies(req.getDependencies());
        Job saved = jobRepository.save(toEntity(req));
        if (saved.getCronExpression() != null && !saved.getCronExpression().isBlank()) {
            schedulerService.scheduleJob(saved);
        }

        validateNoCycle();

        return ResponseEntity.status(HttpStatus.CREATED).body(JobResponse.from(saved));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<JobResponse> updateJob(@PathVariable Long id, @RequestBody JobRequest req) {
        Job current = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id));

        if (!current.getName().equals(req.getName()) && jobRepository.findByName(req.getName()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Job name already exists: " + req.getName());
        }

        validateDependencies(req.getDependencies());

        current.setName(req.getName());
        current.setDescription(req.getDescription());
        current.setCronExpression(req.getCronExpression());
        current.setCommand(req.getCommand());
        current.setDependencies(req.getDependencies() != null ? req.getDependencies() : new ArrayList<>());
        current.setMaxRetries(req.getMaxRetries() > 0 ? req.getMaxRetries() : 3);
        current.setPriority(req.getPriority() > 0 ? req.getPriority() : 5);
        current.setJobGroup(req.getJobGroup() != null ? req.getJobGroup() : "DEFAULT");
        current.setOwner(req.getOwner() != null ? req.getOwner() : "ops-team");

        Job saved = jobRepository.save(current);
        if (saved.getCronExpression() != null && !saved.getCronExpression().isBlank()) {
            schedulerService.scheduleJob(saved);
        }

        validateNoCycle();

        return ResponseEntity.ok(JobResponse.from(saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteJob(@PathVariable Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id));
        schedulerService.unscheduleJob(job);
        jobRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/trigger")
    public ResponseEntity<Void> triggerJob(@PathVariable Long id) {
        if (!jobRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id);
        }

        new Thread(() -> jobService.executeJobById(id, "MANUAL")).start();
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/pause")
    public ResponseEntity<Void> pauseJob(@PathVariable Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id));
        job.setActive(false);
        jobService.updateStatus(job, JobStatus.PAUSED);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/resume")
    public ResponseEntity<Void> resumeJob(@PathVariable Long id) {
        Job job = jobRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id));
        job.setActive(true);
        jobService.updateStatus(job, JobStatus.IDLE);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/logs")
    public ResponseEntity<List<JobExecutionLog>> getJobLogs(@PathVariable Long id) {
        if (!jobRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Job not found: " + id);
        }
        return ResponseEntity.ok(logRepository.findByJobIdOrderByStartedAtDesc(id));
    }

    @GetMapping("/logs/recent")
    public ResponseEntity<List<JobExecutionLog>> getRecentLogs() {
        return ResponseEntity.ok(logRepository.findTop10ByOrderByStartedAtDesc());
    }

    @PostMapping("/import-jcl")
    @Transactional
    public ResponseEntity<List<JobResponse>> importJcl(@RequestParam("file") MultipartFile file) throws IOException {
        String content = new String(file.getBytes(), StandardCharsets.UTF_8);
        List<JobRequest> requests = jclParserService.parseJcl(content);
        List<JobResponse> responses = new ArrayList<>();

        for (JobRequest req : requests) {
            Job job = jobRepository.findByName(req.getName()).orElse(toEntity(req));
            job.setDescription(req.getDescription() != null ? req.getDescription() : "Imported from JCL");
            job.setCronExpression(req.getCronExpression() != null ? req.getCronExpression() : "0 0 2 * * ?");
            job.setCommand(req.getCommand() != null ? req.getCommand() : "UNKNOWN");
            job.setDependencies(req.getDependencies() != null ? req.getDependencies() : new ArrayList<>());
            job.setJobGroup(req.getJobGroup() != null ? req.getJobGroup() : "JCL_IMPORT");
            job.setStatus(JobStatus.IDLE);
            job.setActive(true);

            Job saved = jobRepository.save(job);
            schedulerService.scheduleJob(saved);
            responses.add(JobResponse.from(saved));
        }

        validateNoCycle();

        return ResponseEntity.status(HttpStatus.CREATED).body(responses);
    }

    @PostMapping("/run-group/{group}")
    public ResponseEntity<Map<String, String>> runGroup(@PathVariable String group) {
        if (jobRepository.findByJobGroup(group).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No jobs found in group: " + group);
        }

        new Thread(() -> jobService.runGroupInDagOrder(group)).start();
        return ResponseEntity.ok(Map.of("message", "Group execution started: " + group));
    }

    @PostMapping("/run-pipeline")
    public ResponseEntity<Void> runFullPipeline() {
        new Thread(jobService::executeFullPipeline).start();
        return ResponseEntity.ok().build();
    }

    @PostMapping("/run-full-pipeline")
    public ResponseEntity<Void> runFullPipelineAlias() {
        new Thread(jobService::executeFullPipeline).start();
        return ResponseEntity.ok().build();
    }

    private Job toEntity(JobRequest req) {
        return Job.builder()
                .name(req.getName())
                .description(req.getDescription())
                .cronExpression(req.getCronExpression())
                .command(req.getCommand())
                .dependencies(req.getDependencies() != null ? req.getDependencies() : new ArrayList<>())
                .maxRetries(req.getMaxRetries() > 0 ? req.getMaxRetries() : 3)
                .priority(req.getPriority() > 0 ? req.getPriority() : 5)
                .jobGroup(req.getJobGroup() != null ? req.getJobGroup() : "DEFAULT")
                .owner(req.getOwner() != null ? req.getOwner() : "ops-team")
                .status(JobStatus.IDLE)
                .active(true)
                .build();
    }

    private void validateDependencies(List<String> dependencies) {
        if (dependencies == null || dependencies.isEmpty()) {
            return;
        }

        List<String> missing = dependencies.stream()
                .filter(dep -> jobRepository.findByName(dep).isEmpty())
                .toList();

        if (!missing.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown dependencies: " + missing);
        }
    }

    private void validateNoCycle() {
        try {
            dagExecutorService.computeExecutionOrder(jobRepository.findAll());
        } catch (IllegalStateException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage());
        }
    }
}
