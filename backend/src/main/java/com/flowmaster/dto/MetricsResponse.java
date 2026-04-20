package com.flowmaster.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MetricsResponse {
    private long totalJobs;
    private double successRate;
    private long avgDurationMs;
    private long failedToday;
    
    private List<HistoryPoint> history;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class HistoryPoint {
        private String time;
        private int completed;
    }
}
