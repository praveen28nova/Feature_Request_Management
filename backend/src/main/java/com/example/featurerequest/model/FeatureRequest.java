package com.example.featurerequest.model;

import com.example.featurerequest.enums.FeatureStatus;
import com.example.featurerequest.enums.Visibility;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "feature_requests")
public class FeatureRequest {

    @Id
    private String id;

    @Indexed(unique = true)
    private String requestNo;

    private String title;

    /**
     * Lowercased, whitespace-collapsed title used to enforce the unique title rule in MongoDB.
     */
    @Indexed(unique = true)
    private String normalizedTitle;

    private String description;
    private FeatureStatus status;
    private Visibility visibility;
    private String adminRemarks;
    private UserSnapshot createdBy;
    private UserSnapshot updatedBy;
    private Instant createdAt;
    private Instant updatedAt;
    private int version;

    public static class UserSnapshot {
        private String userId;
        private String name;
        private String email;

        public UserSnapshot() {}

        public UserSnapshot(String userId, String name, String email) {
            this.userId = userId;
            this.name = name;
            this.email = email;
        }

        public String getUserId() {
            return userId;
        }

        public void setUserId(String userId) {
            this.userId = userId;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getRequestNo() {
        return requestNo;
    }

    public void setRequestNo(String requestNo) {
        this.requestNo = requestNo;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getNormalizedTitle() {
        return normalizedTitle;
    }

    public void setNormalizedTitle(String normalizedTitle) {
        this.normalizedTitle = normalizedTitle;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public FeatureStatus getStatus() {
        return status;
    }

    public void setStatus(FeatureStatus status) {
        this.status = status;
    }

    public Visibility getVisibility() {
        return visibility;
    }

    public void setVisibility(Visibility visibility) {
        this.visibility = visibility;
    }

    public String getAdminRemarks() {
        return adminRemarks;
    }

    public void setAdminRemarks(String adminRemarks) {
        this.adminRemarks = adminRemarks;
    }

    public UserSnapshot getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(UserSnapshot createdBy) {
        this.createdBy = createdBy;
    }

    public UserSnapshot getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(UserSnapshot updatedBy) {
        this.updatedBy = updatedBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    public int getVersion() {
        return version;
    }

    public void setVersion(int version) {
        this.version = version;
    }
}
