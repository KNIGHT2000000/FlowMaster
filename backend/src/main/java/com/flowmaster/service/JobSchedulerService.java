package com.flowmaster.service;

import com.flowmaster.model.Job;
import com.flowmaster.quartz.JobExecutorTask;
import com.flowmaster.repository.JobRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.quartz.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class JobSchedulerService {

    private final Scheduler scheduler;
    private final JobRepository jobRepository;

    @PostConstruct
    public void initSchedulers() {
        try {
            scheduler.clear();
            List<Job> allJobs = jobRepository.findAll();
            for (Job job : allJobs) {
                scheduleJob(job);
            }
            if (!scheduler.isStarted()) {
                scheduler.start();
            }
        } catch (SchedulerException e) {
            log.error("Failed to initialize schedules", e);
        }
    }

    public void scheduleJob(Job job) {
        if (job.getCronExpression() == null || job.getCronExpression().isBlank()) {
            return;
        }
        try {
            String group = job.getJobGroup() != null && !job.getJobGroup().isBlank() ? job.getJobGroup() : "DEFAULT";
            if (!CronExpression.isValidExpression(job.getCronExpression())) {
                log.warn("Skipping schedule for {} due to invalid cron: {}", job.getName(), job.getCronExpression());
                return;
            }

            JobKey jobKey = JobKey.jobKey(job.getName(), group);
            if (scheduler.checkExists(jobKey)) {
                scheduler.deleteJob(jobKey);
            }

            JobDetail jobDetail = JobBuilder.newJob(JobExecutorTask.class)
                    .withIdentity(jobKey)
                    .usingJobData("jobId", job.getId())
                    .build();

            CronTrigger trigger = TriggerBuilder.newTrigger()
                    .withIdentity(job.getName() + "Trigger", group)
                    .withSchedule(CronScheduleBuilder.cronSchedule(job.getCronExpression()))
                    .build();

            scheduler.scheduleJob(jobDetail, trigger);
            log.info("Scheduled job {} with cron {}", job.getName(), job.getCronExpression());
        } catch (SchedulerException e) {
            log.error("Error scheduling job {}", job.getName(), e);
        }
    }

    public void unscheduleJob(Job job) {
        try {
            String group = job.getJobGroup() != null && !job.getJobGroup().isBlank() ? job.getJobGroup() : "DEFAULT";
            JobKey jobKey = JobKey.jobKey(job.getName(), group);
            if (scheduler.checkExists(jobKey)) {
                scheduler.deleteJob(jobKey);
                log.info("Unscheduled job {}", job.getName());
            }
        } catch (SchedulerException e) {
            log.error("Error unscheduling job {}", job.getName(), e);
        }
    }
}
