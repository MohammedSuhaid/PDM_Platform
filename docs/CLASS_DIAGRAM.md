# 📐 NexusEdu Platform: Comprehensive Full-System Class Diagram

This document contains the complete object-oriented class diagram and data model architecture for the **NexusEdu Platform** (formerly Explain-and-Teach / E-T Platform).

---

## 1. Full System Unified Class Diagram (Mermaid)

```mermaid
classDiagram
    %% ==========================================
    %% DOMAIN ENTITIES
    %% ==========================================

    class User {
        +ObjectId _id
        +String name
        +String email
        +String password
        +String role
        +String[] roles
        +String bio
        +String avatar
        +String[] skillsTeach
        +String[] skillsLearn
        +WeeklyAvailability[] weeklyAvailability
        +Reputation reputation
        +Number tokenBalance
        +Privilege[] privileges
        +Date createdAt
        +matchPassword(enteredPassword) Boolean
        +generateAuthToken() String
    }

    class Reputation {
        +Number elo
        +Number ratingCount
        +String[] badges
    }

    class WeeklyAvailability {
        +String day
        +String startTime
        +String endTime
    }

    class Privilege {
        +String name
        +Date expiresAt
    }

    class Connection {
        +ObjectId _id
        +ObjectId requester
        +ObjectId recipient
        +String status
        +String requesterRole
        +String recipientRole
        +String message
        +Date createdAt
        +Date respondedAt
    }

    class Post {
        +ObjectId _id
        +ObjectId author
        +String content
        +String topic
        +String postType
        +String videoUrl
        +MediaItem[] media
        +ObjectId sharedPost
        +String shareCommentary
        +ObjectId[] likes
        +Comment[] comments
        +Number sharesCount
        +Date createdAt
    }

    class MediaItem {
        +String source
        +String url
        +String providerId
        +Boolean embeddable
        +String poster
        +Number durationSec
        +String hlsUrl
        +String mime
        +Number sizeBytes
        +String fallbackUrl
        +String status
        +Date probedAt
    }

    class Comment {
        +ObjectId user
        +String text
        +Date createdAt
    }

    class Explanation {
        +ObjectId _id
        +String title
        +String content
        +String type
        +String videoUrl
        +InteractiveStep[] interactiveSteps
        +ObjectId author
        +ObjectId[] coAuthors
        +String[] tags
        +Number views
        +Number averageRating
        +RatingBreakdown ratingBreakdown
        +Number ratingCount
        +Number version
        +VersionHistory[] versionHistory
        +Boolean isFlagged
        +String flagReason
        +Boolean isApproved
        +Date createdAt
        +Date updatedAt
    }

    class RatingBreakdown {
        +Number clarity
        +Number depth
        +Number structure
    }

    class InteractiveStep {
        +Number stepNumber
        +String instruction
        +String codeSnippet
    }

    class VersionHistory {
        +Number version
        +String title
        +String content
        +Date editedAt
    }

    class Rating {
        +ObjectId _id
        +ObjectId explanation
        +ObjectId user
        +Number overallScore
        +RatingBreakdown rubricScores
        +String feedback
        +Date createdAt
    }

    class Bookmark {
        +ObjectId _id
        +ObjectId user
        +ObjectId explanation
        +String folder
        +Date createdAt
    }

    class TutoringSession {
        +ObjectId _id
        +ObjectId tutor
        +ObjectId learner
        +String skill
        +String status
        +Date scheduledTime
        +Number durationMinutes
        +String meetingLink
        +String sharedDocContent
        +SessionFeedback feedback
        +Number skillPointsTransferred
        +Date createdAt
    }

    class SessionFeedback {
        +Number tutorRating
        +Number learnerRating
        +String comments
    }

    class Conversation {
        +ObjectId _id
        +ObjectId[] participants
        +Boolean isGroup
        +String groupName
        +String lastMessage
        +Date lastMessageAt
        +Date createdAt
    }

    class Message {
        +ObjectId _id
        +ObjectId conversation
        +ObjectId sender
        +String text
        +ObjectId[] readBy
        +Date createdAt
    }

    class Exam {
        +ObjectId _id
        +String title
        +String description
        +ObjectId supervisor
        +ObjectId[] invigilators
        +Number durationMinutes
        +ExamQuestion[] questions
        +ExamineeRecord[] examinees
        +Date startTime
        +Date endTime
        +Boolean isPublished
        +Boolean isLaunched
        +Date launchedAt
        +Date createdAt
    }

    class ExamQuestion {
        +String questionText
        +String type
        +String[] options
        +String correctAnswer
        +String starterCode
        +String language
        +String prompt
        +Number points
    }

    class ExamineeRecord {
        +ObjectId user
        +String status
        +Number score
        +Number grade
        +String feedback
        +Date gradedAt
        +ObjectId gradedBy
        +Number infractionCount
        +Infraction[] infractions
        +ExamineeAnswer[] answers
        +Date submittedAt
    }

    class Infraction {
        +String type
        +Date timestamp
        +String details
    }

    class ExamineeAnswer {
        +Number questionIndex
        +String answer
    }

    class SkillPointTransaction {
        +ObjectId _id
        +ObjectId fromUser
        +ObjectId toUser
        +Number amount
        +String type
        +String status
        +String signature
        +String referenceId
        +Date createdAt
        +generateSignature(secret) String
    }

    class Report {
        +ObjectId _id
        +ObjectId reporter
        +String contentType
        +ObjectId contentId
        +String reason
        +String status
        +Date createdAt
        +Date resolvedAt
        +ObjectId resolvedBy
    }

    class Taxonomy {
        +ObjectId _id
        +String topic
        +String category
        +String description
        +String[] keywords
    }

    class Notification {
        +ObjectId _id
        +ObjectId recipient
        +ObjectId sender
        +String type
        +String title
        +String message
        +ObjectId entityId
        +String entityType
        +String url
        +Boolean read
        +Date createdAt
    }

    %% ==========================================
    %% RELATIONSHIPS & ASSOCIATIONS
    %% ==========================================

    User "1" *-- "1" Reputation : has
    User "1" *-- "0..*" WeeklyAvailability : defines
    User "1" *-- "0..*" Privilege : earns
    
    User "1" -- "0..*" Connection : requests (requester)
    User "1" -- "0..*" Connection : receives (recipient)
    
    User "1" -- "0..*" Post : authors
    Post "1" *-- "0..*" MediaItem : attaches
    Post "1" *-- "0..*" Comment : receives
    Post "0..1" -- "0..*" Post : reshares (sharedPost)
    User "0..*" -- "0..*" Post : likes
    
    User "1" -- "0..*" Explanation : authors
    User "0..*" -- "0..*" Explanation : coAuthors
    Explanation "1" *-- "0..*" InteractiveStep : contains
    Explanation "1" *-- "0..*" VersionHistory : maintains
    
    Explanation "1" -- "0..*" Rating : receives
    User "1" -- "0..*" Rating : submits
    
    User "1" -- "0..*" Bookmark : saves
    Explanation "1" -- "0..*" Bookmark : target
    
    User "1" -- "0..*" TutoringSession : tutors
    User "1" -- "0..*" TutoringSession : learns
    TutoringSession "1" *-- "0..1" SessionFeedback : records
    
    User "2..*" -- "0..*" Conversation : participates in
    Conversation "1" *-- "0..*" Message : contains
    User "1" -- "0..*" Message : sends
    
    User "1" -- "0..*" Exam : supervises
    Exam "1" *-- "1..*" ExamQuestion : contains
    Exam "1" *-- "0..*" ExamineeRecord : tracks
    ExamineeRecord "1" *-- "0..*" Infraction : flags
    ExamineeRecord "1" *-- "0..*" ExamineeAnswer : answers
    
    User "1" -- "0..*" SkillPointTransaction : transfers from
    User "1" -- "0..*" SkillPointTransaction : transfers to
    
    User "1" -- "0..*" Report : files (reporter)
    User "1" -- "0..*" Notification : receives
```

---

## 2. Module Breakdown & Relationship Table

| Module | Primary Entities | Relationships & Multiplicity | Business Constraints |
|---|---|---|---|
| **Identity & Social Graph** | `User`, `Connection`, `Reputation` | `User` (1) ↔ `Connection` (0..\*)<br>`User` (1) ↔ `Reputation` (1) | Unique compound index on `(requester, recipient)`. Self-connection disallowed. Mutual auto-accept on ping-pong request. |
| **Social Feed & Media** | `Post`, `MediaItem`, `Comment` | `User` (1) ↔ `Post` (0..\*)<br>`Post` (1) ↔ `MediaItem` (0..\*)<br>`Post` (0..1) ↔ `Post` (0..\*) | Feed strictly filtered by accepted connections + viewer. Excludes broken media. Supports resharing with nested commentary. |
| **Academic Repository** | `Explanation`, `Rating`, `Bookmark` | `User` (1) ↔ `Explanation` (0..\*)<br>`Explanation` (1) ↔ `Rating` (0..\*) | Compound index on `(isFlagged, isApproved, averageRating)`. One rating per user per explanation. |
| **Peer Tutoring** | `TutoringSession`, `SessionFeedback` | `User` (1) ↔ `TutoringSession` (0..\*) (tutor)<br>`User` (1) ↔ `TutoringSession` (0..\*) (learner) | Escrow token lock on session booking; transfer settled upon completion. WebRTC signaling attached. |
| **Communication Engine** | `Conversation`, `Message` | `User` (2..\*) ↔ `Conversation` (0..\*)<br>`Conversation` (1) ↔ `Message` (0..\*) | Gated by connection status or active tutoring session (HTTP 403 `not_connected` enforcement). |
| **Examination & Proctoring** | `Exam`, `ExamQuestion`, `ExamineeRecord` | `User` (1) ↔ `Exam` (0..\*) (supervisor)<br>`Exam` (1) ↔ `ExamineeRecord` (0..\*) | Synchronized countdown clock. Real-time infraction dispatch for tab switches and camera disconnects. |
| **Economy & Ledger** | `SkillPointTransaction` | `User` (1) ↔ `SkillPointTransaction` (0..\*) | Cryptographic HMAC-SHA256 signature auditing every token debit and credit. |
| **Governance & Quality** | `Report`, `Taxonomy` | `User` (1) ↔ `Report` (0..\*) | Content moderation queue with resolution tracking and admin auditing. |
| **Real-Time Notification Engine** | `Notification` | `User` (1) ↔ `Notification` (0..\*) | Compound index on `(recipient, read, createdAt)`. Real-time WebSocket relay. Automatic self-notification suppression. |
