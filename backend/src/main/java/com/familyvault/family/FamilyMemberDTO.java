package com.familyvault.family;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FamilyMemberDTO {
    private UUID id;
    private UUID userId;
    private String email;
    private String firstName;
    private String lastName;
    private FamilyRole role;
    private boolean canUpload;
    private boolean canDelete;
    private boolean canManageMembers;
    private boolean invitationAccepted;
}
