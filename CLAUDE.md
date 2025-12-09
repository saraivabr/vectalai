# Vectal.ai

Productivity and task management application with AI-powered features.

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
    chat.ts      # AI chat endpoint (Gemini API)
  _app.tsx       # App wrapper with ErrorBoundary and ToastProvider
components/      # React components
  AgentScreen.tsx  # AI assistant chat interface
  ChatScreen.tsx   # Main chat interface with agent commands
  ErrorBoundary.tsx # Error boundary for component errors
  modals/          # Modal dialogs
  UI/              # Reusable UI primitives
    Toast.tsx      # Toast notification system
contexts/        # React context providers
hooks/           # Custom React hooks
  useTaskAssistant.ts # AI assistant hook (messages, suggestions, notifications, actions)
utils/           # Helper functions and data layer
  storage.ts     # Firestore CRUD operations with StorageError handling
  ai.ts          # AI communication utilities (sendChatMessage, sendAgentMessage)
  firebase.ts    # Firebase config
  agentic.ts     # Agentic mode detection
  taskManager.ts # Task management utilities
styles/          # Global CSS
```

## Code Patterns

### Components
- Functional components with React.FC typing (except ErrorBoundary which uses class component)
- PascalCase for component files and names
- Props interfaces defined inline (e.g., `interface SidebarProps`, `interface ChatMessage`)
- useState/useEffect for local state management
- useRouter for navigation
- sessionStorage for conversation persistence (`assistant_messages_${sessionId}`)

### Error Handling
- **ErrorBoundary** component wraps app and page content to catch React errors
- Try-catch blocks in async operations with error state management
- **StorageError** class for all Firestore operations with operation tracking
- Toast notifications for user-facing errors via useToast hook
- Error banners in components (e.g., AgentScreen) with dismiss functionality
- Fallback error UI with retry and reload options in development mode

### Hooks
- Custom hooks in `hooks/` directory for reusable React logic
- Follow React hooks naming convention (use* prefix)

### Data Layer
- All Firestore operations in `utils/storage.ts`
- TypeScript interfaces for all data models (Task, Project, Note, Idea, Memory)
- Async/await for all Firebase operations
- Custom StorageError class with operation tracking and original error context
- Error handling with createStorageError utility for consistent error messages

### Styling
- TailwindCSS utility classes inline
- Dark theme: bg-[#09090B], text-white, border-white/10
- Custom scrollbar via tailwind-scrollbar plugin

### State Management
- **RefreshContext** for triggering data refetches
- **SessionContext** for session state
- **ToastContext** for global notification management (via ToastProvider)
  - useToast hook provides: showToast, showSuccess, showError, showWarning, showInfo
  - Auto-dismiss after 4s (errors: 6s)
  - Positioned bottom-right with stacked layout
- sessionStorage for AI conversation history
- localStorage for UI preferences (sidebar collapsed, chats)

## Key Data Models

### Storage (`utils/storage.ts`)
- **Task**: id, title, completed, createdAt, dueDate, importance, description, checklist, projectId, recurring, recurringDetails
- **Project**: id, name, description, createdAt, context, excludeUserContext, color
- **Note**: id, content, createdAt
- **Idea**: id, content, createdAt
- **StorageError**: message, operation, originalError (custom error class)

### AI Utilities (`utils/ai.ts`)
- **ChatMessage**: role ('user' | 'assistant'), content
- **sendChatMessage**: (message, mode, userData?) => Promise<string>
- **sendAgentMessage**: (message, context, mode) => Promise<string>

## AI Features

### Chat Assistant (`pages/api/chat.ts`)
- Google Gemini API integration (gemini-2.0-flash model)
- Server-side API endpoint for chat mode only
- Agent commands handled client-side in ChatScreen.tsx
- Response validation with JSON parsing and error handling
- Environment variable: `GEMINI_API_KEY`

### Chat Features
- **Agent Commands** (client-side in ChatScreen.tsx): create/update/delete tasks, projects, notes, ideas
- **Context injection**: User data (tasks, projects, notes, ideas) sent with chat messages for personalized responses
- **Model selection**: UI supports multiple AI models (DeepSeek R1 active, others locked)
- **Agentic mode detection**: `getAgenticMode()` from `utils/agentic.ts`

## UI Language

Interface text in Portuguese (Brazil).

<!-- AUTO-MANAGED: Project context updated by auto-memory plugin -->
