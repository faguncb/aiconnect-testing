import json
from pathlib import Path
from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate
from schema import TestCaseList

from dotenv import load_dotenv
load_dotenv()
# ... rest of your script

workflow = json.loads(Path("generated/workflows/workflow.json").read_text())

prompt = ChatPromptTemplate.from_messages([
    ("system",
     "You are a QA engineer for AI Connect, a browser SDK that connects to "
     "window.aiwallet and an MCP server. Generate test cases for each "
     "workflow. Include positive tests, negative tests for wallet refusal "
     "and wallet absence, negative tests for MCP 500 errors and malformed "
     "tool definitions, and provider stream interruption tests. "
     "Each test case must set mock_scenario to one of: wallet_connected, "
     "wallet_absent, wallet_denied, mcp_500, mcp_malformed_tools, "
     "provider_stream_interrupted, happy_path."),
    ("human", "Workflows:\n{workflows}"),
])

llm = ChatAnthropic(
    model="claude-opus-5-5",
    temperature=0.2,
)

chain = prompt | llm.with_structured_output(
    TestCaseList,
    method="json_schema",   # native Anthropic structured output
)

cases = chain.invoke({"workflows": json.dumps(workflow)})
Path("generated/test_cases/test_cases.json").write_text(
    cases.model_dump_json(indent=2)
)