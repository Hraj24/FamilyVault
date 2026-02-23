# FamilyVault
Secure document management platform for families.

## Quick Start

### Prerequisites
- Docker & Docker Compose
- Java 17+ (for local development)
- Node.js 18+ (for local development)

### Run with Docker
```bash
docker-compose up -d
```
Access the application at http://localhost

### Local Development

#### Backend
```bash
cd backend
mvn spring-boot:run
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Architecture
- **Backend**: Spring Boot 3.2 (Java 17)
- **Frontend**: React 18 + Vite + Tailwind CSS
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **Storage**: MinIO (S3-compatible)
- **Proxy**: Nginx

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register |
| POST | /api/auth/login | Login |
| POST | /api/family/create | Create family |
| POST | /api/family/invite | Invite member |
| POST | /api/doc/upload | Upload document |
| GET | /api/doc/{id} | Get document |
| GET | /api/audit/logs | Audit logs |
| POST | /api/emergency/checkin | Activity check-in |
