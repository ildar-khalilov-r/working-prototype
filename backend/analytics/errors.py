from rest_framework.exceptions import ValidationError
from rest_framework.views import exception_handler as default_handler


def exception_handler(exc, context):
    response = default_handler(exc, context)
    if response is None or response.status_code != 400:
        return response

    details = exc.get_full_details()
    if not isinstance(exc, ValidationError) or not isinstance(details, dict):
        details = {"non_field_errors": details}
    response.data = {
        field: errors if isinstance(errors, list) else [errors]
        for field, errors in details.items()
    }
    return response
