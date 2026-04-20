package com.flowmaster.dto;

import com.flowmaster.model.Job;
import com.flowmaster.model.JobStatus;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class JobResponse {
    private Long id;
    private String name;
    private String description;
    private String cronExpression;
    private JobStatus status;
    private String command;
    private List<String> dependencies;
    private int retryCount;
    private int maxRetries;
    private int priority;
    private String jobGroup;
    private String owner;
    private LocalDateTime lastRunAt;
    private LocalDateTime nextRunAt;
    private Long lastDurationMs;
    private boolean active;

    public static JobResponse from(Job job) {
        return JobResponse.builder()
                .id(job.getId())
                .name(job.getName())
                .description(job.getDescription())
                .cronExpression(job.getCronExpression())
                .status(job.getStatus())
                .command(job.getCommand())
                .dependencies(job.getDependencies())
                .retryCount(job.getRetryCount())
                .maxRetries(job.getMaxRetries())
                .priority(job.getPriority())
                .jobGroup(job.getJobGroup())
                .owner(job.getOwner())
                .lastRunAt(job.getLastRunAt())
                .nextRunAt(job.getNextRunAt())
                .lastDurationMs(job.getLastDurationMs())
                .active(job.isActive())
                .build();
    }
}
