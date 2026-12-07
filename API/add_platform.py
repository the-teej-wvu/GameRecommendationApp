from API.execute_procedure import execute_procedure


def add_platform(platform_name: str, manufacturer: str | None = None):
    return execute_procedure("AddPlatform", (platform_name, manufacturer), one=True, commit=True)
