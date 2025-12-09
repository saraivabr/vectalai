# Vectal.ai

Productivity and task management application with AI-powered features and comprehensive error handling.

## Build & Development

```bash
npm run dev      # Start development server (localhost:3000)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Tech Stack

- **Framework**: Next.js 14 (Pages Router)
- **Language**: TypeScript (strict mode)
- **UI**: React 18, TailwindCSS
- **Database**: Firebase Firestore
- **Auth**: Firebase Authentication
- **AI**: Google Gemini (gemini-2.0-flash)
- **Icons**: Lucide React

## Architecture

```
pages/           # Next.js pages (route-based)
  api/           # API routes
    chat.ts      # AI chat endpoint (Gemini via environment config)
  _app.tsx       # App wrapper with providers and error boundary
components/      # React components
  AgentScreen.tsx         # AI assistant chat interface
  ChatScreen.tsx          # Chat UI with agent command handling
  ErrorBoundary.tsx       # Error boundary for catching render errors
  modals/                 # Modal dialogs
  UI/
    Toast.tsx             # Context-based toast notification system
    Card.tsx              # Card component
    Button.tsx            # Button component
contexts/        # React context providers
  SessionContext  # Session state
  RefreshContext  # Data refresh triggering
  ToastContext    # Toast/notification provider (from Toast.tsx)
utils/           # Helper functions and data layer
  ai.ts           # AI integration with Gemini
  storage.ts      # Firestore CRUD operations with StorageError class
  firebase.ts     # Firebase config
  agentic.ts      # Agentic mode detection utilities
styles/          # Global CSS
  globals.css     # Global styles with animations
.context/        # Project context snapshots (auto-generated)
  context-snapshot.json   # JSON snapshot of architectural decisions
  session-*.md            # Session notes with implementation details
```

## Error Handling Architecture

### StorageError Class (`utils/storage.ts`)
- Custom error class extending Error with operation tracking
- All 16 CRUD operations wrapped in try-catch blocks
- Provides consistent error messages with original error context
```typescript
class StorageError extends Error {
  constructor(message: string, public readonly operation: string, public readonly originalError?: unknown)
}
```
- Operations tracked: getTasks, addTask, updateTask, deleteTask, getProjects, addProject, updateProject, deleteProject, getNotes, addNote, updateNote, deleteNote, getIdeas, addIdea, updateIdea, deleteIdea

### ErrorBoundary Component (`components/ErrorBoundary.tsx`)
- React class component for catching render-phase errors
- Dual-level placement:
  - Root level in `_app.tsx`: catches critical application errors
  - Page level: catches recoverable component errors
- User-friendly fallback UI with retry and reload options
- Development mode displays error stack trace and error boundary details

### Toast Notification System (`components/UI/Toast.tsx`)
- Context-based toast provider and `useToast()` hook
- Four notification types: success, error, warning, info
- Auto-dismiss: 4 seconds default, 6 seconds for errors
- Stacked layout positioned bottom-right
- Smooth animations via `animate-slide-in` CSS keyframe

## Code Patterns

### Components
- Functional components with React.FC typing
- PascalCase for component files and names
- Props interfaces defined inline (e.g., `interface SidebarProps`)
- useState/useEffect for local state management
- useRouter for navigation
- ErrorBoundary wrapping for error isolation

### Error Handling Pattern
```typescript
// In components
const { showSuccess, showError } = useToast();
try {
  await addTask(taskData);
  showSuccess('Task created');
} catch (error) {
  if (error instanceof StorageError) {
    showError(`Failed: ${error.message}`);
  }
}
```

### Data Layer
- All Firestore operations in `utils/storage.ts`
- StorageError thrown on operation failures
- Async/await with individual error handling
- Type-safe operations with TypeScript interfaces

### Styling
- TailwindCSS utility classes inline
- Dark theme: bg-[#09090B], text-white, border-white/10
- CSS animations in `globals.css`:
  - `animate-slide-in`: Toast slide in from bottom
  - `animate-fadeInUp`: Dropdown fade and slide up

### State Management
- ToastContext for notifications (global access via useToast hook)
- SessionContext for session state
- RefreshContext for triggering data refetches
- sessionStorage for conversation persistence

## Key Data Models

### Storage (`utils/storage.ts`)
Operations for: Task, Project, Note, Idea
- Each model supports: get, add, update, delete operations
- All operations throw StorageError on failure

### Toast/Notification (`components/UI/Toast.tsx`)
```typescript
type ToastType = 'success' | 'error' | 'warning' | 'info';
interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}
```

## AI Features

### Chat Endpoint (`pages/api/chat.ts`)
- Gemini 2.0 Flash model integration via Google Generative AI API
- Server-side only (chat mode)
- Environment variable: `GEMINI_API_KEY`
- Message history passed in request body
- Response validation with JSON parsing and error handling
- Agent commands handled client-side in ChatScreen.tsx (not via API)

### AI Utilities (`utils/ai.ts`)
- `sendChatMessage()`: Sends chat messages to `/api/chat` endpoint
- `sendAgentMessage()`: Sends agent messages with context
- Environment variable: `NEXT_PUBLIC_GEMINI_API_KEY`
- Context injection: User data (tasks, projects, notes, ideas) in chat mode

### Agentic Mode (`utils/agentic.ts`)
- Pattern-based detection: `/agent`, `/ai`, `@agent`, `@ai`
- `getAgenticMode()`: Returns 'agentic' or 'normal'
- Used in AgentScreen for mode indicator

## Environment Variables

```env
GEMINI_API_KEY=<your-gemini-api-key>
NEXT_PUBLIC_GEMINI_API_KEY=<your-gemini-public-api-key>
```

## Build Status

Last validated: 2025-12-08
- TypeScript: PASSED
- Lint: PASSED
- Build: SUCCESS

## Recent Changes (2025-12-08)

### Security
- Moved hardcoded API keys to environment variables
- Created `.env.local` for local development

### Error Handling
- Implemented StorageError class for consistent error tracking
- Added ErrorBoundary components at root and page levels
- Implemented Toast notification system with context provider
- Wrapped all CRUD operations with error handling

### Component Updates
- Fixed TypeScript assertions in ChatScreen
- Removed debug console.logs
- Added error state handling in AgentScreen

### CSS
- Added animation keyframes for Toast slide-in
- Added animation keyframes for dropdown fade-in

## Architectural Decisions

1. **Error propagation**: Errors thrown from storage layer, caught in components, displayed via Toast
2. **ErrorBoundary placement**: Both root (critical) and page (recoverable) levels
3. **Toast vs Error Banner**: Toast for transient notifications, error banners for persistent issues
4. **Type assertions**: Using non-null assertions (`id!`) where Firestore guarantees IDs
5. **API key security**: Environment variables for all sensitive credentials

## Next Steps

- Integrate useToast in more components for consistent error feedback
- Add production error tracking (Sentry or similar)
- Implement retry logic for failed Firestore operations
- Add loading skeletons during data fetches
