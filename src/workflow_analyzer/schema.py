from pydantic import BaseModel, Field
from typing import List, Optional

class Step(BaseModel):
    action: str
    actor: str  # "site_sdk" | "wallet" | "visitor" | "mcp_server" | "provider"
    boundary: Optional[str] = None  # "wallet" | "mcp" | "provider" | None

class Workflow(BaseModel):
    name: str
    description: str
    actors: List[str]
    preconditions: List[str] = Field(default_factory=list)
    steps: List[Step]
    postconditions: List[str] = Field(default_factory=list)

class WorkflowList(BaseModel):
    product: str = "AI Connect"
    workflows: List[Workflow]