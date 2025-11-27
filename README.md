# Serrinha - Project Management Platform

Serrinha is a comprehensive project management application designed to help teams organize, track, and visualize their projects from start to finish. Built with modern web technologies, it provides an intuitive interface for managing tasks, timelines, budgets, and milestones.

## 🌐 Live Demo

**Try the fully deployed version:** [serrinha.vercel.app](https://serrinha.vercel.app)

## ✨ Features

### Project Management
- **Create and manage projects** with custom names, descriptions, and target dates
- **Project dashboard** with real-time metrics and progress tracking
- **Project settings** for easy configuration and updates

### Task Management
- **Create and assign tasks** with owners, categories, and phases
- **Set priorities** (Critical, High, Medium, Low) and status tracking
- **Task dependencies** - link tasks that must be completed in sequence
- **Auto-scheduling** - automatically calculate start and due dates based on dependencies
- **Comprehensive task list** - view and edit all tasks from a centralized interface

### Timeline Visualization
- **Interactive Gantt chart** - visualize your project timeline with all scheduled tasks
- **Zoom controls** - adjust the timeline view for better visibility
- **Dependency visualization** - see how tasks are connected and scheduled

### Budget Tracking
- Track planned vs. actual expenses
- Monitor budget usage with visual progress indicators
- Keep financials organized per project

### Milestones
- Set and track key project milestones
- Monitor milestone completion status
- View upcoming milestones on the dashboard

### Authentication
- Secure user authentication via Supabase
- Protected routes and project access control

## 🛠️ Tech Stack

- **Frontend Framework:** React 18 with TypeScript
- **Build Tool:** Vite
- **UI Components:** shadcn/ui (Radix UI primitives)
- **Styling:** Tailwind CSS
- **Backend:** Supabase (PostgreSQL database, authentication)
- **State Management:** React Context API
- **Data Fetching:** TanStack Query (React Query)
- **Routing:** React Router
- **Date Handling:** date-fns
- **Charts:** Recharts

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher) - [Install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- npm or yarn package manager
- Supabase account and project

### Installation

1. **Clone the repository**
   ```sh
   git clone <YOUR_GIT_URL>
   cd <YOUR_PROJECT_NAME>
   ```

2. **Install dependencies**
   ```sh
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` (or `.env.local`) file in the root directory with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY=your_anon_key_here
   ```

4. **Start the development server**
   ```sh
   npm run dev
   ```

   The application will be available at `http://localhost:5173` (or the port shown in your terminal).

### Building for Production

```sh
npm run build
```

The production build will be in the `dist` directory.

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── layout/         # Layout components
│   ├── ui/             # shadcn/ui components
│   └── GanttChart.tsx  # Timeline visualization
├── contexts/           # React context providers
│   ├── AuthContext.tsx # Authentication state
│   └── ProjectContext.tsx # Project state
├── hooks/              # Custom React hooks
├── integrations/       # External service integrations
│   └── supabase/       # Supabase client and types
├── lib/                # Utility functions
├── pages/              # Page components
│   ├── Dashboard.tsx   # Project dashboard
│   ├── Tasks.tsx       # Task management
│   ├── Timeline.tsx    # Gantt chart view
│   ├── ProjectSettings.tsx
│   └── ...
└── App.tsx             # Main application component
```

## 🔧 Development

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run build:dev` - Build in development mode
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build locally

## 📊 Database Schema

The application uses Supabase (PostgreSQL) with the following main tables:
- `projects` - Project information
- `tasks` - Task details with scheduling and dependencies
- `milestones` - Project milestones
- `budget` - Budget tracking items

See the `supabase/migrations/` directory for database schema definitions.

## 🔐 Exporting Supabase Data Model

A Python helper script is available to export your Supabase metadata:

1. Install the dependency:
   ```sh
   pip install requests
   ```

2. Run the export script:
   ```sh
   SUPABASE_URL=https://<project>.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key> \
   python scripts/export_supabase_data_model.py --output supabase_data_model.json
   ```

The script generates a JSON file containing tables, views, enums, foreign keys, and functions from your Supabase project. **Note:** Use a service role key as the metadata endpoints require elevated permissions.

## 📝 License

This project is part of an Applied Programming course final project.

## 🤝 Contributing

This is a course project. For questions or issues, please refer to the course materials or contact the instructor.
