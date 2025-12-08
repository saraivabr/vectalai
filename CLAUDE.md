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
- **AI**: OpenAI (GPT-4o, GPT-4o-mini), Claude (via OpenRouter)
- **Icons**: Lucide React

## Architecture

```
pages/           # Next.js pages (route-based)
  api/           # API routes
    chat.ts      # AI chat endpoint (OpenAI/OpenRouter)
  _app.tsx       # App wrapper with layout
components/      # React components
  AgentScreen.tsx # AI assistant chat interface
  modals/        # Modal dialogs
  UI/            # Reusable UI primitives
contexts/        # React context providers
hooks/           # Custom React hooks
  useTaskAssistant.ts # AI assistant hook
utils/           # Helper functions and data layer
  storage.ts     # Firestore CRUD operations
  firebase.ts    # Firebase config
  ai/            # AI-powered features
    actionExecutor.ts    # Execute AI-parsed actions
    proactiveNotifier.ts # Proactive notifications system
    responseGenerator.ts # AI response templates
    suggestions.ts       # Task suggestion engine
    systemPrompts.ts     # AI system prompts
    taskAnalytics.ts     # Task analytics & insights
    taskSearch.ts        # Intelligent task search
  nlp/           # Natural language processing
    contextManager.ts    # Conversation context tracking
    intentParser.ts      # Intent detection & entity extraction
styles/          # Global CSS
```

## Code Patterns

### Components
- Functional components with React.FC typing
- PascalCase for component files and names
- Props interfaces defined inline (e.g., `interface SidebarProps`)
- useState/useEffect for local state management
- useRouter for navigation

### AI & NLP
- Class-based utilities for AI features (ActionExecutor, ProactiveNotifier, TaskAnalytics, etc.)
- TypeScript interfaces for all action types and results
- Intent detection via regex patterns (Portuguese support)
- Natural language date/time parsing
- Entity extraction (tasks, dates, priorities, projects)
- Conversation context tracking with reference resolution

### Data Layer
- All Firestore operations in `utils/storage.ts`
- TypeScript interfaces for all data models (Task, Project, Note, Idea, Memory)
- Async/await for all Firebase operations

### Styling
- TailwindCSS utility classes inline
- Dark theme: bg-[#09090B], text-white, border-white/10
- Custom scrollbar via tailwind-scrollbar plugin

### State Management
- RefreshContext for triggering data refetches
- SessionContext for session state
- sessionStorage for AI conversation history
- localStorage for UI preferences (sidebar collapsed, chats)

## Key Data Models

### Storage (`utils/storage.ts`)
- **Task**: id, title, completed, dueDate, importance, checklist, projectId, isFocusOfDay, comments
- **Project**: id, name, description, context, color
- **Note**: id, content, pinned, type ('note' | 'memory')
- **Idea**: id, content, createdAt
- **Reminder**: id, title, datetime, recurrence, notificationType
- **Habit**: id, title, streak, completedDates, frequency

### AI Actions (`utils/ai/actionExecutor.ts`)
- **ActionData**: create_task, update_task, delete_task, toggle_complete, set_reminder, set_focus_of_day, add_comment, update_importance, set_due_date
- **ActionResult**: success, message, data, error
- **BulkActionResult**: totalActions, successCount, failureCount, results, summary

### NLP (`utils/nlp/intentParser.ts`)
- **Intent**: create_task, update_task, delete_task, list_tasks, set_reminder, mark_complete, set_priority, set_due_date, search_tasks, get_suggestions
- **ExtractedEntities**: taskName, dueDate, priority, time, projectName, searchQuery, taskId, tags

## AI Features

### Chat Assistant (`pages/api/chat.ts`)
- Multi-model support: GPT-4o, GPT-4o-mini, Claude Sonnet/Haiku/Opus
- System prompts with full context (tasks, habits, user preferences)
- JSON action parsing from AI responses
- Environment variables: `OPENAI_API_KEY`, `OPENROUTER_API_KEY`

### Proactive Notifications (`utils/ai/proactiveNotifier.ts`)
- Time-aware (6h-23h notification window)
- Daily digest (7h-9h), end-of-day review (19h-21h)
- Overdue task alerts, deadline warnings (24h, 2h)
- Habit streak alerts, reminder notifications
- Deduplication with 24h history

### Task Analytics (`utils/ai/taskAnalytics.ts`)
- Completion rate with trend analysis
- Productivity score (completion rate 30%, on-time 30%, habits 20%, focus tasks 20%)
- Task patterns (best days/hours, peak productivity)
- Weekly reports with comparison
- Overdue analysis and project progress tracking

### Smart Search (`utils/ai/taskSearch.ts`)
- Multi-strategy: date-based, priority, status, project, keyword, semantic
- Fuzzy matching with scoring
- Portuguese keyword support
- Search suggestions based on query type

## UI Language

Interface text in Portuguese (Brazil).

<!-- AUTO-MANAGED: Project context updated by auto-memory plugin -->
