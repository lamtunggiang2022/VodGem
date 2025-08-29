# VodGem Backend - Kiến trúc và Triển khai

## 🏗️ Tổng quan Kiến trúc

VodGem Backend được xây dựng với kiến trúc RESTful API sử dụng Next.js, tuân thủ các nguyên tắc:

### Core Architecture
- **Framework**: Next.js 14 với API Routes
- **Database**: PostgreSQL + Prisma ORM  
- **Cache**: Redis cho session và rate limiting
- **Authentication**: JWT với refresh token rotation
- **Security**: Rate limiting, input validation, CORS
- **File Storage**: Local storage + AWS S3 (production)

### Key Features Implemented

#### 1. Authentication System (BE-01, BE-02)
- ✅ Email/Password registration và login
- ✅ JWT access token với 24h expiry
- ✅ Refresh token với 7d expiry
- ✅ Rate limiting cho login attempts
- 🔄 OAuth integration (chuẩn bị)
- 🔄 OTP verification (chuẩn bị)

#### 2. User Profile Management (BE-03)
- ✅ Profile CRUD operations
- ✅ Parental control framework
- 🔄 PIN-based content restriction
- 🔄 Multi-device profile support

#### 3. Content Catalog (BE-04, BE-05, BE-06)
- ✅ Movie/Series listing với pagination
- ✅ Advanced filtering (genre, year, sort)
- ✅ Content detail với related items
- ✅ Search functionality
- 🔄 Elasticsearch integration (phase 2)

#### 4. Viewing Experience (BE-07, BE-08)
- ✅ Viewing progress tracking
- ✅ Continue watching functionality
- 🔄 HLS streaming URL generation
- 🔄 Playback session logging

#### 5. Social Features (BE-09, BE-10)
- ✅ Watchlist management
- 🔄 Rating system
- 🔄 Comment system với moderation
- 🔄 Comment reporting

### Database Schema Highlights

#### Core Entities
```sql
users (authentication & role)
├── profiles (user preferences & parental controls)
├── subscriptions (billing & access)
└── audit_logs (security tracking)

contents (movies & series)
├── seasons (for series)
│   └── episodes (individual episodes)
├── genres (many-to-many)
├── ratings (user ratings)
└── comments (social features)

viewing_progress (continue watching)
watchlist_items (save for later)
notifications (user engagement)
```

#### Security Features
- Role-based access control (RBAC)
- Audit logging cho admin actions
- Rate limiting trên multiple levels
- Input validation với Zod schemas

## 🚀 Cài đặt và Chạy

### Prerequisites
- Node.js 18+
- PostgreSQL 15+
- Redis 6+
- FFmpeg (cho video processing)

### Quick Start

#### 1. Cài đặt Dependencies
```bash
cd server
npm install
```

#### 2. Cấu hình Environment
```bash
cp .env.example .env.local
# Cập nhật database URL, JWT secrets, etc.
```

#### 3. Database Setup
```bash
# Generate Prisma client
npm run db:generate

# Create/update database schema
npm run db:push

# Seed initial data (roles, statuses, etc.)
npm run db:seed
```

#### 4. Chạy Development Server
```bash
npm run dev
# Server chạy tại http://localhost:3001
```

### Docker Deployment
```bash
# Chạy với docker-compose (bao gồm PostgreSQL + Redis)
docker-compose up -d

# Hoặc chỉ build image
docker build -t vodgem-backend .
```

## 📊 API Endpoints Overview

### Authentication (`/api/auth/`)
- `POST /auth/register` - Đăng ký tài khoản
- `POST /auth/login` - Đăng nhập
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Đăng xuất (TODO)

### User Management (`/api/users/`)
- `GET /users/me/profile` - Lấy profile hiện tại
- `PUT /users/me/profile` - Cập nhật profile
- `GET /users/me/progress` - Lịch sử xem phim
- `PUT /users/me/progress` - Cập nhật tiến độ xem

### Content Catalog (`/api/catalog/`)
- `GET /catalog/movies` - Danh sách phim (với filter/search)
- `GET /catalog/movies/[id]` - Chi tiết phim
- `GET /catalog/collections` - Bộ sưu tập (TODO)

### System (`/api/`)
- `GET /health` - Health check

### Planned Endpoints
- `/api/playback/` - Video streaming URLs
- `/api/billing/` - Subscription management
- `/api/cms/` - Admin content management
- `/api/notifications/` - User notifications

## 🔐 Security Implementation

### Authentication Flow
1. User đăng nhập → Server verify credentials
2. Generate JWT access token (24h) + refresh token (7d)
3. Client gửi access token trong Authorization header
4. Server verify token trên mỗi protected endpoint
5. Khi access token expire, client dùng refresh token

### Rate Limiting Strategy
- **Login**: 5 attempts/15 minutes (anti-brute force)
- **API General**: 100 requests/15 minutes
- **Search**: 50 searches/5 minutes
- **Comments**: 10 comments/hour

### Input Validation
- Zod schemas cho tất cả input validation
- Type-safe request/response với TypeScript
- SQL injection prevention qua Prisma ORM

## 📈 Performance Considerations

### Database Optimization
- Proper indexing trên search fields
- Pagination cho large datasets
- N+1 query prevention với Prisma includes

### Caching Strategy
- Redis cho session storage
- Rate limiting counters
- TODO: API response caching

### Scalability
- Stateless API design
- Horizontal scaling ready
- Database connection pooling (pgBouncer recommended)

## 🧪 Testing Strategy

### Unit Tests
- Utility functions
- Business logic validation
- Authentication flows

### Integration Tests
- API endpoint testing
- Database operations
- Authentication middleware

### Load Testing
- Rate limiting verification
- Database performance
- Concurrent user simulation

## 🚀 Deployment Architecture

### Development
```
Developer → Next.js Dev Server → PostgreSQL + Redis (local)
```

### Production
```
Internet → Load Balancer → Next.js Instances → PostgreSQL (RDS) + Redis (ElastiCache)
                                            → CDN (CloudFront) → S3 (Assets)
```

### Monitoring
- Health checks endpoint
- Database connection monitoring
- Redis connection monitoring
- Error logging với Winston
- Performance metrics (TODO)

## 📋 Roadmap & Next Steps

### Phase 1 Completed ✅
- Basic authentication
- User profile management
- Content catalog với search
- Database schema và seeding
- Docker setup

### Phase 2 (Next Sprint)
- HLS streaming integration
- Subscription & billing
- Comment & rating system
- Admin CMS endpoints
- Email notifications

### Phase 3 (Future)
- OAuth providers (Google, Facebook)
- DRM implementation
- Elasticsearch integration
- Advanced recommendation engine
- Mobile app API optimization

## 💡 Development Notes

### Code Quality
- TypeScript strict mode enabled
- ESLint configuration
- Prisma type safety
- Zod validation schemas

### API Design Principles
- RESTful conventions
- Consistent error responses
- Proper HTTP status codes
- Comprehensive API documentation

### Database Design
- Normalized structure
- Foreign key constraints
- Audit trails
- Soft deletes where appropriate

Dự án đã sẵn sàng cho development và có thể scale theo yêu cầu của business.
