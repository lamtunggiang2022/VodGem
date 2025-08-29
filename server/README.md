# VodGem Backend - OTT Platform API

VodGem là một nền tảng xem phim trực tuyến (OTT Platform) được xây dựng với Next.js làm backend API, PostgreSQL làm cơ sở dữ liệu và Redis để cache.

## 🚀 Công nghệ sử dụng

- **Backend Framework**: Next.js 14 với API Routes
- **Database**: PostgreSQL 15+ với Prisma ORM
- **Cache**: Redis
- **Authentication**: JWT với refresh token
- **Validation**: Zod
- **Rate Limiting**: rate-limiter-flexible
- **File Upload**: Multer + AWS S3
- **Payment**: Stripe
- **Video Processing**: FFmpeg

## 📁 Cấu trúc dự án

```
server/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts               # Database seeding
├── src/
│   ├── lib/
│   │   └── prisma.ts         # Prisma client config
│   ├── middleware/
│   │   ├── auth.ts           # Authentication middleware
│   │   └── rateLimiting.ts   # Rate limiting middleware
│   ├── pages/api/            # API endpoints
│   │   ├── auth/            # Authentication endpoints
│   │   ├── catalog/         # Content catalog endpoints
│   │   ├── users/           # User management endpoints
│   │   └── health.ts        # Health check endpoint
│   ├── types/               # TypeScript type definitions
│   ├── utils/               # Utility functions
│   └── services/            # Business logic services
├── package.json
├── next.config.js
├── tsconfig.json
└── README.md
```

## 🛠 Cài đặt và Chạy

### Yêu cầu hệ thống

- Node.js 18+
- PostgreSQL 15+
- Redis 6+
- FFmpeg (cho video processing)

### 1. Cài đặt dependencies

```bash
cd server
npm install
```

### 2. Cấu hình environment variables

```bash
cp .env.example .env.local
```

Cập nhật file `.env.local` với các giá trị thực tế:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/vodgem"

# JWT
JWT_SECRET="your-super-secret-jwt-key"
REFRESH_TOKEN_SECRET="your-refresh-token-secret"

# Redis
REDIS_URL="redis://localhost:6379"

# Stripe (cho thanh toán)
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key"
```

### 3. Thiết lập database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Seed initial data
npm run db:seed
```

### 4. Chạy development server

```bash
npm run dev
```

Server sẽ chạy tại: http://localhost:3001

## 📚 API Documentation

### Authentication Endpoints

#### POST /api/auth/register
Đăng ký tài khoản mới

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "name": "John Doe",
  "language": "vi-VN"
}
```

#### POST /api/auth/login
Đăng nhập

```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

#### POST /api/auth/refresh
Refresh access token

```json
{
  "refreshToken": "refresh_token_here"
}
```

### Catalog Endpoints

#### GET /api/catalog/movies
Lấy danh sách phim với pagination và filter

Query parameters:
- `page`: Trang hiện tại (default: 1)
- `limit`: Số items per page (default: 20, max: 100)
- `q`: Từ khóa tìm kiếm
- `genre`: ID thể loại
- `year`: Năm phát hành
- `sort`: Sắp xếp theo (title, release_date, rating, created_at)
- `order`: Thứ tự (asc, desc)

#### GET /api/catalog/movies/[id]
Lấy chi tiết phim theo ID

### User Profile Endpoints

#### GET /api/users/me/profile
Lấy thông tin profile (yêu cầu authentication)

#### PUT /api/users/me/profile
Cập nhật profile

```json
{
  "name": "New Name",
  "avatarUrl": "https://example.com/avatar.jpg",
  "language": "en-US"
}
```

#### GET /api/users/me/progress
Lấy lịch sử xem phim

#### PUT /api/users/me/progress
Cập nhật tiến độ xem

```json
{
  "contentId": "movie-uuid",
  "progressSeconds": 1800
}
```

### Health Check

#### GET /api/health
Kiểm tra trạng thái hệ thống

## 🔐 Authentication

API sử dụng JWT cho authentication với Bearer token:

```
Authorization: Bearer <access_token>
```

Access token có thời hạn 24h, refresh token có thời hạn 7 ngày.

## 🚦 Rate Limiting

- Login: 5 attempts/15 minutes
- API general: 100 requests/15 minutes  
- OTP: 3 requests/10 minutes
- Comments: 10 comments/hour
- Search: 50 searches/5 minutes

## 📊 Database Schema

### Core Tables

- **users**: Thông tin người dùng
- **profiles**: Profile người dùng
- **contents**: Nội dung phim/series
- **seasons**: Season của series
- **episodes**: Tập phim
- **viewing_progress**: Tiến độ xem
- **watchlist_items**: Danh sách xem sau
- **ratings**: Đánh giá
- **comments**: Bình luận
- **subscriptions**: Gói đăng ký
- **invoices**: Hóa đơn

### Lookup Tables

- **user_roles**: Vai trò người dùng
- **content_types**: Loại nội dung
- **age_ratings**: Phân loại độ tuổi
- **genres**: Thể loại
- **subscription_statuses**: Trạng thái subscription

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables for Production

Cập nhật các biến môi trường sau cho production:

```env
NODE_ENV=production
DATABASE_URL="postgresql://prod_user:prod_pass@prod_host:5432/vodgem"
REDIS_URL="redis://prod_redis_host:6379"
JWT_SECRET="production-jwt-secret"
STRIPE_SECRET_KEY="sk_live_your_live_stripe_key"
```

## 📝 Scripts

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Start production server
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Run database migrations
npm run db:studio    # Open Prisma Studio
npm run db:seed      # Seed database
```

## 🔧 Configuration

### Next.js Configuration

File `next.config.js` đã được cấu hình với:
- Security headers
- API routes optimization
- Body parser limits

### TypeScript Configuration

File `tsconfig.json` với path mapping:
- `@/*` → `./src/*`
- `@/lib/*` → `./src/lib/*`
- `@/types/*` → `./src/types/*`

## 📈 Monitoring & Logging

- Health check endpoint: `/api/health`
- Error logging với Winston
- Database query logging (development)
- Rate limiting metrics

## 🤝 Contributing

1. Fork repository
2. Tạo feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Tạo Pull Request

## 📄 License

Dự án này sử dụng MIT License.

## 📞 Support

Nếu có vấn đề hoặc câu hỏi, vui lòng tạo issue trên GitHub repository.
