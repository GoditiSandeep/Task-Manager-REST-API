from marshmallow import Schema, fields, validate
from app.models.task import PRIORITY_LEVELS, RECURRENCE_PATTERNS, STATUS_LEVELS


class SubtaskInputSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    is_completed = fields.Bool(load_default=False)
    position = fields.Int(load_default=0)


class TaskCreateSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=1, max=200))
    description = fields.Str(load_default="", allow_none=True)
    category_id = fields.Int(allow_none=True)
    project_id = fields.Int(allow_none=True)
    priority = fields.Str(load_default="Medium", validate=validate.OneOf(PRIORITY_LEVELS))
    status = fields.Str(load_default="To Do", validate=validate.OneOf(STATUS_LEVELS))
    start_date = fields.DateTime(allow_none=True)
    due_date = fields.DateTime(allow_none=True)
    estimated_minutes = fields.Int(load_default=30, allow_none=True, validate=validate.Range(min=1, max=10080))
    actual_minutes = fields.Int(load_default=0, allow_none=True, validate=validate.Range(min=0, max=10080))
    is_recurring = fields.Bool(load_default=False)
    recurrence_pattern = fields.Str(load_default="none", validate=validate.OneOf(RECURRENCE_PATTERNS))
    progress = fields.Int(load_default=0, validate=validate.Range(min=0, max=100))
    tags = fields.List(fields.Str(validate=validate.Length(min=1, max=50)), load_default=[])
    subtasks = fields.List(fields.Nested(SubtaskInputSchema), load_default=[])
    dependency_ids = fields.List(fields.Int(), load_default=[])


class TaskUpdateSchema(Schema):
    title = fields.Str(validate=validate.Length(min=1, max=200))
    description = fields.Str(allow_none=True)
    category_id = fields.Int(allow_none=True)
    project_id = fields.Int(allow_none=True)
    priority = fields.Str(validate=validate.OneOf(PRIORITY_LEVELS))
    status = fields.Str(validate=validate.OneOf(STATUS_LEVELS))
    start_date = fields.DateTime(allow_none=True)
    due_date = fields.DateTime(allow_none=True)
    estimated_minutes = fields.Int(allow_none=True, validate=validate.Range(min=1, max=10080))
    actual_minutes = fields.Int(allow_none=True, validate=validate.Range(min=0, max=10080))
    is_recurring = fields.Bool()
    recurrence_pattern = fields.Str(validate=validate.OneOf(RECURRENCE_PATTERNS))
    is_archived = fields.Bool()
    progress = fields.Int(validate=validate.Range(min=0, max=100))
    tags = fields.List(fields.Str(validate=validate.Length(min=1, max=50)))
    dependency_ids = fields.List(fields.Int())


class BulkTaskUpdateSchema(Schema):
    task_ids = fields.List(fields.Int(), required=True, validate=validate.Length(min=1, max=100))
    status = fields.Str(validate=validate.OneOf(STATUS_LEVELS))
    priority = fields.Str(validate=validate.OneOf(PRIORITY_LEVELS))
    category_id = fields.Int(allow_none=True)
    is_archived = fields.Bool()


class CategoryCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=80))
    color = fields.Str(load_default="#6366f1", validate=validate.Regexp(r"^#[0-9A-Fa-f]{6}$"))
    icon = fields.Str(load_default="folder", validate=validate.Length(min=1, max=40))


class ProjectCreateSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=1, max=120))
    description = fields.Str(load_default="", allow_none=True)
    color = fields.Str(load_default="#0ea5e9", validate=validate.Regexp(r"^#[0-9A-Fa-f]{6}$"))
    status = fields.Str(load_default="active", validate=validate.OneOf(["active", "paused", "completed"]))
