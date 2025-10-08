package com.financecore.auth.entity;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

public enum Role {
    USER("Standard user with basic permissions"),
    ADMIN("Administrator with full system access"),
    MANAGER("Manager with elevated permissions"),
    ANALYST("Analyst with read access to analytics"),
    AUDITOR("Auditor with access to audit trails"),
    SUPPORT("Support staff with limited admin access");

    private final String description;

    Role(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }

    public static Set<String> getAllRoleNames() {
        return Arrays.stream(Role.values())
                .map(Role::name)
                .collect(Collectors.toSet());
    }

    public static boolean isValidRole(String roleName) {
        try {
            Role.valueOf(roleName.toUpperCase());
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}