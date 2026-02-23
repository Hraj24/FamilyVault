package com.familyvault.family;

import com.familyvault.common.BaseEntity;
import com.familyvault.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "family_members", uniqueConstraints = {
        @UniqueConstraint(columnNames = { "user_id", "family_id" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FamilyMember extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = true)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "family_id", nullable = false)
    private Family family;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FamilyRole role;

    @Column(name = "can_upload")
    @Builder.Default
    private boolean canUpload = false;

    @Column(name = "can_delete")
    @Builder.Default
    private boolean canDelete = false;

    @Column(name = "can_manage_members")
    @Builder.Default
    private boolean canManageMembers = false;

    @Column(name = "invitation_accepted")
    @Builder.Default
    private boolean invitationAccepted = false;

    @Column(name = "invited_email")
    private String invitedEmail;
}
