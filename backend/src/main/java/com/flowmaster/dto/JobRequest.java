package com.flowmaster.dto;

import lombok.Data;
import java.util.List;

@Data
public class JobRequest {
    private String name;
    private String description;
    private String cronExpression;
    private String command;
    private List<String> dependencies;
    private int maxRetries = 3;
    private int priority = 5;
    private String jobGroup;
    private String owner;
}
