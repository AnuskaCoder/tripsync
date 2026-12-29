from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, Template, select_autoescape

template_dir = Path(__file__).resolve().parent.parent.parent / "prompt_templates"
env = Environment(
    loader=FileSystemLoader(template_dir),
    autoescape=select_autoescape(["html", "xml"]),
    trim_blocks=True,
    lstrip_blocks=True,
)


def get_template(name: str) -> Template:
    return env.get_template(name)


def render_prompt(template_name: str, **kwargs: Any) -> str:
    template = get_template(template_name)
    return template.render(**kwargs)
