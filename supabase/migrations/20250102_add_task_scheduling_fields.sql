-- Add new scheduling fields to tasks
ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS phase TEXT;

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS duration_days INTEGER NOT NULL DEFAULT 1 CHECK (duration_days > 0);

ALTER TABLE tasks
ADD COLUMN IF NOT EXISTS auto_schedule BOOLEAN NOT NULL DEFAULT TRUE;

-- Create table for multiple task dependencies
CREATE TABLE IF NOT EXISTS task_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_task_dependencies_unique
  ON task_dependencies (task_id, depends_on_id);

-- Migrate existing single dependency data if present
INSERT INTO task_dependencies (task_id, depends_on_id)
SELECT id AS task_id, depends_on_id
FROM tasks
WHERE depends_on_id IS NOT NULL
ON CONFLICT (task_id, depends_on_id) DO NOTHING;

-- Remove legacy column and index
DROP INDEX IF EXISTS idx_tasks_depends_on;
ALTER TABLE tasks DROP COLUMN IF EXISTS depends_on_id;

COMMENT ON TABLE task_dependencies IS 'Associates tasks with one or more predecessor tasks';
COMMENT ON COLUMN tasks.phase IS 'Free-form label for grouping tasks by phase';
COMMENT ON COLUMN tasks.duration_days IS 'Planned task duration measured in days';
COMMENT ON COLUMN tasks.auto_schedule IS 'When true, the task start/due dates auto adjust based on predecessors';

