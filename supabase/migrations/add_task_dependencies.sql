-- Add depends_on column to tasks table
ALTER TABLE tasks 
ADD COLUMN IF NOT EXISTS depends_on UUID REFERENCES tasks(id) ON DELETE SET NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_tasks_depends_on ON tasks(depends_on);

-- Add comment for documentation
COMMENT ON COLUMN tasks.depends_on IS 'ID of the task that this task depends on (must be completed first)';

