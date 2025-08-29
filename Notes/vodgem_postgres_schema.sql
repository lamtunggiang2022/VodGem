-- =================================================================
-- 1. KÍCH HOẠT EXTENSIONS VÀ ĐỊNH NGHĨA HÀM/TRIGGER
-- =================================================================

-- Kích hoạt các extension cần thiết
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Hàm để tự động cập nhật cột `updated_at`
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Hàm trigger để kiểm tra `contents.type` phải là 'series'
CREATE OR REPLACE FUNCTION check_series_type()
RETURNS TRIGGER AS $$
DECLARE
    series_type_uuid UUID;
    actual_content_type_id UUID;
BEGIN
    SELECT id INTO series_type_uuid FROM content_types WHERE name = 'series';
    SELECT content_type_id INTO actual_content_type_id FROM contents WHERE id = NEW.series_id;
    IF actual_content_type_id <> series_type_uuid THEN
        RAISE EXCEPTION 'Invalid content type: seasons/subscriptions can only be added to content of type "series".';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- CORRECTED: Các hàm trigger để đặt giá trị default thay cho subquery
CREATE OR REPLACE FUNCTION set_default_user_ids()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role_id IS NULL THEN
        NEW.role_id := (SELECT id FROM user_roles WHERE name = 'viewer');
    END IF;
    IF NEW.status_id IS NULL THEN
        NEW.status_id := (SELECT id FROM user_statuses WHERE name = 'pending_verification');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_default_content_ids()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.age_rating_id IS NULL THEN
        NEW.age_rating_id := (SELECT id FROM age_ratings WHERE name = 'G');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_default_comment_ids()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status_id IS NULL THEN
        NEW.status_id := (SELECT id FROM comment_statuses WHERE name = 'visible');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_default_ingest_job_ids()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status_id IS NULL THEN
        NEW.status_id := (SELECT id FROM ingest_job_statuses WHERE name = 'pending');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =================================================================
-- 2. TẠO VÀ ĐIỀN DỮ LIỆU CHO CÁC BẢNG TRA CỨU (LOOKUP TABLES)
-- =================================================================

CREATE TABLE user_roles ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO user_roles (name) VALUES ('viewer'), ('admin'), ('super_admin');

CREATE TABLE user_statuses ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO user_statuses (name) VALUES ('active'), ('locked'), ('pending_verification');

CREATE TABLE content_types ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO content_types (name) VALUES ('movie'), ('series');

CREATE TABLE age_ratings ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(10) UNIQUE NOT NULL, description TEXT );
INSERT INTO age_ratings (name, description) VALUES
('G', 'General Audiences'), ('PG', 'Parental Guidance Suggested'), ('PG-13', 'Parents Strongly Cautioned'),
('R', 'Restricted'), ('NC-17', 'Adults Only');

CREATE TABLE subscription_statuses ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO subscription_statuses (name) VALUES ('active'), ('canceled'), ('past_due'), ('pending');

CREATE TABLE billing_cycles ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO billing_cycles (name) VALUES ('monthly'), ('yearly');

CREATE TABLE invoice_statuses ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO invoice_statuses (name) VALUES ('paid'), ('due'), ('failed'), ('void');

CREATE TABLE ingest_job_statuses ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO ingest_job_statuses (name) VALUES ('pending'), ('processing'), ('completed'), ('failed');

CREATE TABLE comment_statuses ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO comment_statuses (name) VALUES ('visible'), ('hidden_by_moderator'), ('reported');

CREATE TABLE notification_types ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(50) UNIQUE NOT NULL );
INSERT INTO notification_types (name) VALUES ('new_episode'), ('promotion'), ('system');

CREATE TABLE genres ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name VARCHAR(100) UNIQUE NOT NULL );
INSERT INTO genres (name) VALUES ('Hành động'), ('Tình cảm'), ('Hài kịch'), ('Kinh dị'), ('Khoa học viễn tưởng');

-- =================================================================
-- 3. TẠO CÁC BẢNG DỮ LIỆU CHÍNH
-- =================================================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    oauth_provider VARCHAR(50),
    oauth_id VARCHAR(255),
    -- CORRECTED: Removed DEFAULT subquery
    role_id UUID NOT NULL REFERENCES user_roles(id),
    status_id UUID NOT NULL REFERENCES user_statuses(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(oauth_provider, oauth_id)
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
-- CORRECTED: Added trigger to set defaults on insert
CREATE TRIGGER set_user_defaults BEFORE INSERT ON users FOR EACH ROW EXECUTE PROCEDURE set_default_user_ids();

CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    avatar_url TEXT,
    language CHAR(5) DEFAULT 'vi-VN',
    parental_pin_hash VARCHAR(255),
    age_rating_limit_id UUID REFERENCES age_ratings(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TABLE contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_type_id UUID NOT NULL REFERENCES content_types(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    release_date DATE,
    duration_in_minutes INT,
    poster_url TEXT,
    trailer_url TEXT,
    age_rating_id UUID NOT NULL REFERENCES age_ratings(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON contents FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
CREATE TRIGGER set_content_defaults BEFORE INSERT ON contents FOR EACH ROW EXECUTE PROCEDURE set_default_content_ids();

CREATE TABLE content_genres (
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    genre_id UUID NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
    PRIMARY KEY (content_id, genre_id)
);

CREATE TABLE seasons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    series_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    season_number INT NOT NULL,
    title VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (series_id, season_number)
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON seasons FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
CREATE TRIGGER trigger_check_series_type BEFORE INSERT OR UPDATE ON seasons FOR EACH ROW EXECUTE PROCEDURE check_series_type();

CREATE TABLE episodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    season_id UUID NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
    episode_number INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    duration_in_minutes INT,
    hls_manifest_url TEXT,
    thumbnail_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (season_id, episode_number)
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON episodes FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TABLE viewing_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content_id UUID REFERENCES contents(id) ON DELETE CASCADE,
    episode_id UUID REFERENCES episodes(id) ON DELETE CASCADE,
    progress_seconds INT NOT NULL,
    last_watched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (profile_id, content_id, episode_id),
    CONSTRAINT check_content_or_episode CHECK ((content_id IS NOT NULL AND episode_id IS NULL) OR (content_id IS NULL AND episode_id IS NOT NULL))
);

CREATE TABLE watchlist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (profile_id, content_id)
);

CREATE TABLE ratings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    rating_value SMALLINT NOT NULL CHECK (rating_value >= 1 AND rating_value <= 5),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (profile_id, content_id)
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON ratings FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();

CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    status_id UUID NOT NULL REFERENCES comment_statuses(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER set_timestamp BEFORE UPDATE ON comments FOR EACH ROW EXECUTE PROCEDURE trigger_set_timestamp();
CREATE TRIGGER set_comment_defaults BEFORE INSERT ON comments FOR EACH ROW EXECUTE PROCEDURE set_default_comment_ids();

CREATE TABLE comment_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    comment_id UUID NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
    reporter_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(comment_id, reporter_profile_id)
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type_id UUID NOT NULL REFERENCES notification_types(id),
    title VARCHAR(255) NOT NULL,
    message TEXT,
    related_content_id UUID REFERENCES contents(id) ON DELETE SET NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE series_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    series_id UUID NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (profile_id, series_id)
);
CREATE TRIGGER trigger_check_series_type BEFORE INSERT OR UPDATE ON series_subscriptions FOR EACH ROW EXECUTE PROCEDURE check_series_type();

CREATE TABLE plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'VND',
    billing_cycle_id UUID NOT NULL REFERENCES billing_cycles(id),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE promo_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_percentage NUMERIC(5, 2),
    discount_amount NUMERIC(10, 2),
    expires_at TIMESTAMPTZ,
    max_uses INT,
    current_uses INT DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT check_discount_type CHECK ((discount_percentage IS NOT NULL AND discount_amount IS NULL) OR (discount_percentage IS NULL AND discount_amount IS NOT NULL))
);

CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES plans(id) ON DELETE RESTRICT,
    status_id UUID NOT NULL REFERENCES subscription_statuses(id),
    start_date TIMESTAMPTZ NOT NULL,
    end_date TIMESTAMPTZ,
    auto_renews BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    amount_due NUMERIC(10, 2) NOT NULL,
    amount_paid NUMERIC(10, 2),
    status_id UUID NOT NULL REFERENCES invoice_statuses(id),
    due_date DATE,
    paid_at TIMESTAMPTZ,
    payment_gateway_ref VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ingest_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    episode_id UUID UNIQUE REFERENCES episodes(id) ON DELETE SET NULL,
    submitted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    source_file_path TEXT NOT NULL,
    status_id UUID NOT NULL REFERENCES ingest_job_statuses(id),
    progress_percentage SMALLINT DEFAULT 0,
    error_log TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
CREATE TRIGGER set_ingest_job_defaults BEFORE INSERT ON ingest_jobs FOR EACH ROW EXECUTE PROCEDURE set_default_ingest_job_ids();

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(255) NOT NULL,
    target_entity VARCHAR(100),
    target_id TEXT,
    details JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =================================================================
-- 4. TẠO CÁC CHỈ MỤC (INDEXES)
-- =================================================================

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_contents_title_trgm ON contents USING gin (title gin_trgm_ops);
CREATE INDEX idx_contents_release_date ON contents(release_date DESC);
CREATE INDEX idx_contents_type_id ON contents(content_type_id);
CREATE INDEX idx_content_genres_genre_id ON content_genres(genre_id);
CREATE INDEX idx_seasons_series_id ON seasons(series_id);
CREATE INDEX idx_episodes_season_id ON episodes(season_id);
CREATE INDEX idx_viewing_progress_content_id ON viewing_progress(content_id);
CREATE INDEX idx_viewing_progress_episode_id ON viewing_progress(episode_id);
CREATE INDEX idx_watchlist_items_content_id ON watchlist_items(content_id);
CREATE INDEX idx_ratings_content_id ON ratings(content_id);
CREATE INDEX idx_comments_content_id ON comments(content_id);
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_invoices_subscription_id ON invoices(subscription_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- =================================================================
-- 5. TẠO CÁC KHUNG NHÌN (VIEWS) CHO DASHBOARD
-- =================================================================

CREATE OR REPLACE VIEW daily_revenue_summary AS
SELECT
    DATE(i.paid_at) AS revenue_date,
    SUM(i.amount_paid) AS total_revenue,
    COUNT(i.id) AS total_transactions
FROM
    invoices i
JOIN invoice_statuses ist ON i.status_id = ist.id
WHERE
    ist.name = 'paid' AND i.paid_at IS NOT NULL
GROUP BY
    DATE(i.paid_at)
ORDER BY
    revenue_date DESC;

CREATE OR REPLACE VIEW total_content_views AS
WITH view_counts AS (
    SELECT
        c.id AS content_id, c.title, ct.name as type_name, COUNT(DISTINCT vp.profile_id) AS view_count
    FROM viewing_progress vp
    JOIN contents c ON vp.content_id = c.id
    JOIN content_types ct ON c.content_type_id = ct.id
    WHERE vp.content_id IS NOT NULL
    GROUP BY c.id, c.title, ct.name
    UNION ALL
    SELECT
        s.series_id AS content_id, c.title, ct.name as type_name, COUNT(DISTINCT vp.profile_id) AS view_count
    FROM viewing_progress vp
    JOIN episodes e ON vp.episode_id = e.id
    JOIN seasons s ON e.season_id = s.id
    JOIN contents c ON s.series_id = c.id
    JOIN content_types ct ON c.content_type_id = ct.id
    WHERE vp.episode_id IS NOT NULL
    GROUP BY s.series_id, c.title, ct.name
)
SELECT
    content_id, title, type_name, SUM(view_count) as total_views
FROM view_counts
GROUP BY content_id, title, type_name
ORDER BY total_views DESC;

-- Kết thúc script