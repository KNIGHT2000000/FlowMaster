package com.flowmaster.quartz;

import com.flowmaster.model.Job;
import com.flowmaster.repository.JobRepository;
import com.flowmaster.service.JobService;
import lombok.extern.slf4j.Slf4j;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.springframework.context.ApplicationContext;
import org.springframework.scheduling.quartz.QuartzJobBean;

@Slf4j
public class JobExecutorTask extends QuartzJobBean {

    @Override
    protected void executeInternal(JobExecutionContext context) throws JobExecutionException {
        try {
            ApplicationContext ctx = (ApplicationContext) context.getScheduler().getContext().get("applicationContext");
            JobService jobService = ctx.getBean(JobService.class);
            JobRepository jobRepository = ctx.getBean(JobRepository.class);

            Long jobId = context.getJobDetail().getJobDataMap().getLong("jobId");
            jobRepository.findById(jobId).ifPresent(job -> {
                if (job.isActive()) {
                    log.info("Quartz triggering job: {}", job.getName());
                    jobService.executeJob(job);
                } else {
                    log.info("Quartz skipped job because it is paused: {}", job.getName());
                }
            });
        } catch (Exception e) {
            log.error("Failed to execute scheduled job", e);
            throw new JobExecutionException(e);
        }
    }
}
