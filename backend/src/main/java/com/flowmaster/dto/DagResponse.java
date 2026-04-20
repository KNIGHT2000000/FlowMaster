package com.flowmaster.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
public class DagResponse {
    private List<DagNode> nodes;
    private List<DagEdge> edges;

    @Data
    @AllArgsConstructor
    public static class DagNode {
        private String id;       // job name
        private String label;    // display name
        private String status;   // for color coding
        private String group;    // job group
        private int priority;
    }

    @Data
    @AllArgsConstructor
    public static class DagEdge {
        private String id;       // "source->target"
        private String source;   // dependency job name
        private String target;   // dependent job name
        private boolean animated; // true when source is RUNNING
    }
}
