from marshmallow import Schema, ValidationError, fields, validate, validates_schema


class RegisterSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    username = fields.Str(validate=validate.Length(min=3, max=80))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6, max=128))
    timezone = fields.Str(load_default="Asia/Kolkata", validate=validate.Length(min=2, max=64))
    preferred_language = fields.Str(load_default="en", validate=validate.OneOf(["en", "te", "hi"]))


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=1, max=128))


class ProfileUpdateSchema(Schema):
    name = fields.Str(validate=validate.Length(min=2, max=120))
    timezone = fields.Str(validate=validate.Length(min=2, max=64))
    preferred_language = fields.Str(validate=validate.OneOf(["en", "te", "hi"]))
    daily_goal = fields.Int(validate=validate.Range(min=1, max=50))
    bio = fields.Str(allow_none=True, validate=validate.Length(max=300))
    avatar_color = fields.Str(validate=validate.Regexp(r"^#[0-9A-Fa-f]{6}$"))


class ChangePasswordSchema(Schema):
    current_password = fields.Str(required=True)
    new_password = fields.Str(required=True, validate=validate.Length(min=6, max=128))

    @validates_schema
    def check_different(self, data, **kwargs):
        if data.get("current_password") == data.get("new_password"):
            raise ValidationError("New password must differ from current password.", field_name="new_password")


class OtpRequestSchema(Schema):
    email = fields.Email(required=True)


class OtpVerifySchema(Schema):
    email = fields.Email(required=True)
    otp = fields.Str(required=True, validate=validate.Length(min=6, max=6))
