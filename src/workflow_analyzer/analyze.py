import json
from pathlib import Path
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from schema import WorkflowList

DOCS = """
AI Connect places window.aiwallet in the page before site scripts run.
The SDK calls status. If connected, the site knows the account.
If not connected, the visitor clicks connect. The wallet unlocks,
opens an approval window, and the visitor approves the site.
The SDK fetches tool definitions from the site's MCP server via McpToolSource.
The SDK calls chat(messages, tools) on the wallet. The wallet streams the
provider's answer. When the model requests a tool, the SDK calls the MCP
server with callTool(name, arguments), adds the result, and sends the
conversation again. The loop ends when the model returns plain text.
"""

prompt = ChatPromptTemplate.from_messages([
    ("system",
     "Extract workflows as JSON. Every step must name the actor and, if the "
     "step crosses into the wallet, the MCP server, or the provider stream, "
     "set boundary to 'wallet', 'mcp', or 'provider'."),
    ("human", "Documentation:\n{docs}"),
])

llm = ChatOpenAI(model="gpt-4o-mini", temperature=0)
chain = prompt | llm.with_structured_output(WorkflowList)

result = chain.invoke({"docs": DOCS})
Path("generated/workflows/workflow.json").write_text(
    result.model_dump_json(indent=2)
)