from jinja2 import Environment, FileSystemLoader, select_autoescape
from pathlib import Path

template_dir = Path(__file__).parent / "prompt_templates"
env = Environment(
    loader=FileSystemLoader(template_dir),
    autoescape=select_autoescape(["html", "xml"]),
    trim_blocks=True,
    lstrip_blocks=True,
)


def get_template(name: str):
    return env.get_template(name)


def render_prompt(template_name: str, **kwargs) -> str:
    template = get_template(template_name)
    return template.render(**kwargs)