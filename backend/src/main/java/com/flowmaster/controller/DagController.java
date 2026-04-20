package com.flowmaster.controller;

import com.flowmaster.dto.DagResponse;
import com.flowmaster.model.Job;
import com.flowmaster.model.JobStatus;
import com.flowmaster.service.DagExecutorService;
import com.flowmaster.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dag")
@RequiredArgsConstructor
public class DagController {

    private final JobService jobService;
    private final DagExecutorService dagExecutor;

    @GetMapping("/graph")
    public ResponseEntity<DagResponse> getDagGraph() {
        List<Job> allJobs = jobService.getAllJobsInExecutionOrder();
        
        List<DagResponse.DagNode> nodes = new ArrayList<>();
        List<DagResponse.DagEdge> edges = new ArrayList<>();

        for (Job job : allJobs) {
            nodes.add(new DagResponse.DagNode(
                    job.getName(),
                    job.getName(),
                    job.getStatus() != null ? job.getStatus().name() : JobStatus.IDLE.name(),
                    job.getJobGroup(),
                    job.getPriority()
            ));

            if (job.getDependencies() != null) {
                for (String dep : job.getDependencies()) {
                    Job depJob = allJobs.stream().filter(j -> j.getName().equals(dep)).findFirst().orElse(null);
                    boolean animated = (depJob != null && depJob.getStatus() == JobStatus.RUNNING);
                    
                    edges.add(new DagResponse.DagEdge(
                            dep + "->" + job.getName(),
                            dep,
                            job.getName(),
                            animated
                    ));
                }
            }
        }

        DagResponse response = new DagResponse();
        response.setNodes(nodes);
        response.setEdges(edges);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/validate")
    public ResponseEntity<Map<String, Object>> validateDag() {
        List<Job> jobs = jobService.getAllJobsInExecutionOrder();
        try {
            dagExecutor.computeExecutionOrder(jobs);
            return ResponseEntity.ok(Map.of(
                    "valid", true,
                    "message", "DAG is valid",
                    "totalJobs", jobs.size(),
                    "nodes", jobs.stream().map(Job::getName).collect(Collectors.toList())
            ));
        } catch (IllegalStateException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "valid", false,
                    "message", ex.getMessage(),
                    "totalJobs", jobs.size()
            ));
        }
    }
}
