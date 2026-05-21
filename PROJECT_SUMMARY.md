# Chatify - Tổng quan Dự án

## Giới thiệu

**Chatify** là ứng dụng chat thời gian thực full-stack, hỗ trợ nhắn tin 1-1 và nhóm với nhiều tính năng hiện đại.

---

## Tech Stack

| Layer | Công nghệ |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4, shadcn/ui, Zustand, Socket.IO Client |
| **Backend** | Express 5, MongoDB + Mongoose 9, Socket.IO 4, JWT |
| **Auth** | JWT access token (30m) + refresh token (14d, HttpOnly cookie), Google OAuth 2.0 |
| **Services** | Cloudinary (ảnh), Resend (email), Swagger (API docs) |

---

## Cấu trúc dự án

```
mock-project/
├── backend/src/
│   ├── server.js              # Entry point (port 5001)
│   ├── controllers/           # auth, user, friend, message, conversation, googleAuth
│   ├── models/                # User, Message, Conversation, Friend, FriendRequest, OTP, Session
│   ├── routes/                # auth, user, friend, message, conversation
│   ├── middlewares/           # JWT verify, protectedRoute
│   ├── socket/                # Socket.IO events (new-message, read-message, message-reacted...)
│   └── swagger.json           # API docs tại /api-docs
├── frontend/src/
│   ├── App.tsx                # Router (signin, signup, /, forgot-password, google/callback...)
│   ├── pages/                 # 7 pages
│   ├── components/
│   │   ├── chat/              # MessageItem, MessageInput, ChatWindow, Reactions, SeenAvatars...
│   │   ├── auth/              # Sign-in/Sign-up forms, ProtectedRoute
│   │   ├── sidebar/           # Conversation list, search
│   │   ├── profile/           # User profile, settings
│   │   └── ui/                # 22 shadcn/ui components
│   ├── stores/                # useAuthStore, useChatStore, useSocketStore, useThemeStore...
│   ├── services/              # authService, chatService, friendService, userService
│   └── types/                 # TypeScript interfaces
└── docs/                      # Tài liệu thiết kế & implementation
```

---

## Tính năng chính

### Chat & Real-time
- Nhắn tin trực tiếp (1-1) và nhóm
- **Reactions** (emoji): 6 quick emojis, toggle add/remove, real-time sync
- **Reply**: trả lời tin nhắn cụ thể, hiển thị quoted block
- **Forward**: chuyển tiếp tin nhắn đến conversation khác
- **Unsend**: thu hồi tin nhắn (soft-delete), hiển thị "This message was unsent"
- **Remove**: ẩn tin nhắn của người khác (client-side)
- **Seen receipts**: hiển thị avatar những người đã đọc, real-time update
- **Typing indicator**, **online status**
- **Infinite scroll** tin nhắn cũ

### Xác thực
- Đăng ký/đăng nhập username + password
- **Google OAuth 2.0** (Authorization Code Flow)
- JWT access token + refresh token (HttpOnly cookie)
- **Auto-refresh token** qua Axios interceptor (403 → refresh → retry)
- Quên mật khẩu (OTP qua email)

### Quản lý
- Kết bạn (gửi/chấp nhận/từ chối friend request)
- Tạo nhóm chat, quản lý thành viên
- Tìm kiếm người dùng, hội thoại
- Chỉnh sửa profile, avatar (upload Cloudinary)
- Dark/Light theme

---

## API Endpoints

| Route | Mô tả |
|-------|-------|
| `POST /api/auth/signup` | Đăng ký |
| `POST /api/auth/signin` | Đăng nhập |
| `POST /api/auth/refresh` | Refresh token |
| `GET /api/auth/google` | Google OAuth redirect |
| `GET /api/auth/google/callback` | Google OAuth callback |
| `GET /api/users/me` | Lấy profile |
| `GET /api/friends` | Danh sách bạn bè |
| `POST /api/friends/request` | Gửi lời mời kết bạn |
| `GET /api/conversations` | Danh sách hội thoại |
| `POST /api/messages` | Gửi tin nhắn |
| `PATCH /api/messages/:id/react` | Toggle reaction |
| `DELETE /api/messages/:id/unsend` | Thu hồi tin nhắn |
| `POST /api/messages/forward` | Chuyển tiếp tin nhắn |

---

## Socket Events

| Event | Hướng | Mô tả |
|-------|-------|-------|
| `new-message` | Server → Client | Tin nhắn mới |
| `read-message` | Server → Client | Cập nhật seen receipts |
| `message-reacted` | Server → Client | Cập nhật reactions |
| `message-unsent` | Server → Client | Tin nhắn bị thu hồi |
| `online-users` | Server → Client | Danh sách online |
| `typing` / `stop-typing` | Bidirectional | Trạng thái đang gõ |

---

## Luồng hoạt động chính

### Auth Flow
1. User đăng nhập → Backend trả `accessToken` + set `refreshToken` cookie
2. Mọi request gắn `Authorization: Bearer <token>`
3. Khi token hết hạn (403) → Axios interceptor gọi `/auth/refresh` → lấy token mới → retry request gốc

### Chat Flow
1. Sau khi auth, `useSocketStore` kết nối Socket.IO với access token
2. Gửi tin nhắn: `POST /api/messages` → Backend lưu DB → emit `new-message` qua Socket
3. Nhận tin nhắn: Socket listener → `useChatStore.addMessage()` → UI re-render
4. Nếu đang mở conversation đó → tự động `markAsSeen()`
