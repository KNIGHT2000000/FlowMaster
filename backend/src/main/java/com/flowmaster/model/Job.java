package com.flowmaster.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Job {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String name;

    private String description;

    private String cronExpression; // e.g. "0 0/10 * * * ?"

    @Enumerated(EnumType.STRING)
    private JobStatus status;  // IDLE, RUNNING, SUCCESS, FAILED, RETRYING, PAUSED, WAITING

    private String command;  // simulated command, e.g. "ETL_EXTRACT --source=DB2"

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "job_dependencies",
        joinColumns = @JoinColumn(name = "job_id"))
    @Column(name = "dependency_name")
    @Builder.Default
    private List<String> dependencies = new ArrayList<>();

    private int retryCount;
    private int maxRetries;      // default 3
    private int priority;        // 1-10, higher = runs first in same group

    private String jobGroup;     // grouping label e.g. "BANKING", "ETL"
    private String owner;        // simulated team owner

    private LocalDateTime lastRunAt;
    private LocalDateTime nextRunAt;
    private Long lastDurationMs; // how long last run took in milliseconds

    private boolean active;      // paused or not
}
