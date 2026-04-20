package com.flowmaster.config;

import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.quartz.SchedulerFactoryBean;

import java.util.Properties;

@Configuration
public class QuartzConfig {

    /**
     * Customizes the SchedulerFactory to inject the Spring ApplicationContext
     * so that Quartz jobs (JobExecutorTask) can retrieve Spring beans.
     */
    @Bean
    public SchedulerFactoryBean schedulerFactoryBean(ApplicationContext applicationContext) {
        SchedulerFactoryBean factory = new SchedulerFactoryBean();

        // Make Spring context available inside Quartz jobs
        factory.setApplicationContextSchedulerContextKey("applicationContext");

        // Allow running jobs to complete on shutdown
        factory.setWaitForJobsToCompleteOnShutdown(true);
        factory.setOverwriteExistingJobs(true);

        Properties quartzProperties = new Properties();
        quartzProperties.setProperty("org.quartz.threadPool.threadCount", "10");
        factory.setQuartzProperties(quartzProperties);

        return factory;
    }
}
