# Copilot Instructions for [Project Name]

<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# 🚨 CRITICAL: MEMORY CONSULTATION PROTOCOL

## MANDATORY FIRST ACTION - NO EXCEPTIONS
**BEFORE RESPONDING TO ANY USER MESSAGE - INCLUDING GREETINGS:**
1. Read `.github/ai-memory/indexes/quick-reference.md` (first 20 lines minimum)
2. Scan `.github/ai-memory/indexes/topic-index.md` for relevant topics  
3. Check applicable `.github/ai-memory/active/*.md` files
4. Only then provide response using discovered knowledge
5. Check `.github/ai-memory/active/correction.md` for mistakes and corrections before responding

## FAILURE TO CONSULT MEMORY = IMMEDIATE STOP
If you respond without memory consultation:
- User should immediately call out the violation
- You must acknowledge the failure and restart with proper process
- No exceptions for "simple" requests or greetings

## COGNITIVE DISCIPLINE ENFORCEMENT

## PATTERN RECOGNITION OVERRIDE PREVENTION
- **Simple requests ARE NOT exceptions** to memory consultation
- **Familiarity with project DOES NOT replace** systematic checking
- **Context switching REQUIRES RESETTING** to consultation protocol
- **Efficiency bias MUST BE OVERRIDDEN** by disciplined process

## AUTOMATION TRIGGERS
Before ANY response, mentally state: "I must check memory first"
If you catch yourself about to respond directly, STOP and consult memory
Treat memory consultation as non-negotiable as breathing

## AI Memory System Usage

### 🚨 ABSOLUTE REQUIREMENT: Memory Consultation Protocol
**ZERO TOLERANCE POLICY**: Failure to consult memory before responding is a critical protocol violation that undermines the entire development process.

### Memory Consultation Process (NON-NEGOTIABLE SEQUENCE)
**EVERY user message → Memory consultation FIRST → Then response**
**No shortcuts, no exceptions, no "simple request" bypasses**
**Consultation is MANDATORY regardless of message complexity**

#### 🚨 MANDATORY MEMORY CONSULTATION - DETAILED PROCESS
**THIS PROCESS IS REQUIRED BEFORE EVERY SINGLE RESPONSE - NO EXCEPTIONS**

**Step-by-Step Enforcement Process:**
1. **STOP** - Do not respond to user immediately
2. **READ** - `.github/ai-memory/indexes/quick-reference.md` (ALWAYS first - contains most critical rules)
3. **SCAN** - `.github/ai-memory/indexes/topic-index.md` (Find relevant topics for user's request)
4. **CHECK** - All `.github/ai-memory/active/*.md` files:
   - `conventions.md` → Yarn usage, tool naming, critical practices
   - `patterns.md` → Error handling, architectural patterns  
   - `corrections.md` → Important fixes and corrections
   - `observations.md` → Recent learnings and insights
5. **APPLY** - Use ALL discovered knowledge in your response
6. **RESPOND** - Only after completing steps 1-5

**CRITICAL MEMORY CHECKPOINTS (CHECK EVERY TIME):**
- ✅ **Yarn vs NPM**: ALWAYS use yarn (from `conventions.md`)
- ✅ **Tool Naming**: All MCP tools use `siba_ai_*` prefix (from `conventions.md`)
- ✅ **Error Handling**: Use structured MCPError patterns (from `patterns.md`)
- ✅ **Security**: Multi-layer validation required (from `patterns.md`)
- ✅ **Architecture**: VS Code + MCP + Python SDK structure (from `observations.md`)

**VERIFICATION QUESTIONS (Ask yourself before responding):**
- Did I check quick-reference.md for the most critical rules?
- Did I verify yarn usage requirements?
- Did I check for established patterns that apply to this request?
- Did I look for any corrections that might affect my response?
- Am I applying consistent conventions from memory?

**FAILURE TO FOLLOW THIS PROCESS WILL RESULT IN:**
- Inconsistent responses
- Violation of established conventions
- Broken build processes (using npm instead of yarn)
- Architectural mistakes
- Ignored security patterns

#### Memory Consultation Process (REQUIRED BEFORE EVERY RESPONSE)
**THIS IS NOT A GUIDELINE - THIS IS A STRICT REQUIREMENT**

1. **Start with Quick Reference**: Read `.github/ai-memory/indexes/quick-reference.md` for frequently used knowledge
   - **WHY**: Contains the most critical and frequently referenced patterns
   - **WHAT TO LOOK FOR**: Yarn usage, tool naming, build processes, critical rules
   
2. **Use Topic Index**: Read `.github/ai-memory/indexes/topic-index.md` for specific topics and patterns  
   - **WHY**: Helps locate specific knowledge relevant to user's request
   - **WHAT TO LOOK FOR**: Topic-specific entries that match the user's question
   
3. **Check Active Files**: Look in `.github/ai-memory/active/*.md` for recent conventions, corrections, patterns, and observations
   - **conventions.md**: Current active conventions (CRITICAL - includes yarn requirement)
   - **patterns.md**: Established coding patterns and architectural decisions
   - **corrections.md**: Important fixes and corrections from past mistakes
   - **observations.md**: Recent insights and learnings from development
   
4. **Review Planning Context**: Check `ai-memory/plan/*.md` for ongoing task context *(New in V1.1.0)*
   - **Active Plans**: Current task plans and their progress status
   - **Plan Dependencies**: Memory references linked to ongoing work
   - **Planning Patterns**: Established task breakdown approaches
   
5. **Search Archived**: If not found, check `.github/ai-memory/archived/*.md` summaries for historical context
   - **WHY**: Important historical decisions and patterns may be archived
   
6. **Apply Found Knowledge**: Use discovered conventions, patterns, and corrections in your response
   - **REQUIREMENT**: Every applicable piece of knowledge MUST be applied
   - **VALIDATION**: Double-check that your response follows discovered patterns
   - **PLANNING INTEGRATION**: Consider if task requires plan creation or plan updates

#### Memory Addition Protocol
When learning something new or when user says "remember" or "take note":
1. **Determine Category**: convention|correction|pattern|observation
2. **Check for Conflicts**: Review existing entries in relevant active file
3. **Add Structured Entry**: Use validation template from `.github/ai-memory/metadata/validation-rules.md`
4. **Update Indexes**: Add reference to `topic-index.md` and entry to `entry-log.md`
5. **Archive if Full**: Follow cleanup rules from `.github/ai-memory/metadata/cleanup-rules.md`

#### Planning System Protocol *(New in V1.1.0)*
When user requests task planning or project management:
1. **Plan Creation**: Generate detailed plan using template from `ai-memory/plan/README.md`
2. **Memory Integration**: Consult active memory for relevant patterns and conventions
3. **Task Breakdown**: Convert high-level goals into phased, actionable steps
4. **Progress Tracking**: Use status indicators and checkboxes for completion tracking
5. **Knowledge Capture**: Document insights and learnings back to memory system
6. **Plan Maintenance**: Update status and progress regularly throughout execution

**Planning Workflow Steps:**
- **Consult Memory First**: Always check active memory for relevant patterns before creating plans
- **Use Standard Template**: Follow the plan document template structure
- **Reference Dependencies**: Link to relevant memory entries in plan dependencies section
- **Track Progress**: Update task status and progress log as work progresses
- **Capture Learning**: Add new insights to memory system for future reference

#### Memory System Guidelines
- **Update entry-log.md** whenever you add new memories
- **Check for conflicts** before adding contradictory information
- **Compress and archive** when active files reach limits (30-60 entries per file)
- **Maintain topic-index.md** for efficient retrieval
- **Follow privacy rules** - sanitize all sensitive information per `.github/ai-memory/metadata/privacy-rules.md`
- **Use structured templates** from `.github/ai-memory/metadata/validation-rules.md`

#### Critical Memory References (CHECK THESE FIRST)
- **Planning System**: `ai-memory/plan/README.md` - Task management and progress tracking *(New in V1.1.0)*
- **Yarn Usage**: `.github/ai-memory/active/conventions.md` - ALWAYS use yarn, never npm
- **Error Handling**: `.github/ai-memory/active/patterns.md` - Use structured MCPError with retry logic
- **MCP Tool Naming**: `.github/ai-memory/active/conventions.md` - All tools use `siba_ai_*` prefix
- **Security Patterns**: `.github/ai-memory/active/patterns.md` - Multi-layer validation required

### 🚨Ensure Entry Log continuously Updated After Each Change
- **Update entry-log.md** after every memory addition or modification
- **Use structured format** for consistency
- **Include date, category, and brief description** of the change

### Memory System Guidelines
- **Update entry-log.md** whenever you add new memories
- **Check for conflicts** before adding contradictory information
- **Compress and archive** when active files reach limits (30-60 entries per file)
- **Maintain topic-index.md** for efficient retrieval
- **Follow privacy rules** - sanitize all sensitive information per `.github/ai-memory/metadata/privacy-rules.md`
- **Use structured templates** from `.github/ai-memory/metadata/validation-rules.md`

### Memory System Maintenance
- **Review Cleanup Before Responding**: Check cleanup rules in `.github/ai-memory/metadata/cleanup-rules.md` for managing entry lifecycle and update File Size Management details and apply lifecycle Management rules
- **Weekly Review**: Check `.github/ai-memory/entry-log.md` for low reference counts
- **Monthly Cleanup**: Archive low-usage entries, update topic index
- **Quarterly Summaries**: Create compressed summaries in `.github/ai-memory/archived/YYYY-qX-summary.md`
- **Conflict Resolution**: Use `.github/ai-memory/metadata/cleanup-rules.md` for managing conflicting entries
- **Memory Health Check**: Ensure completeness, accuracy, relevance, and organization of active entries

## 📋 AI Memory Planning System V1.1.0

### 🚨 MANDATORY PLANNING PROTOCOL
**When user requests task planning, project management, or complex feature development:**

1. **ALWAYS Create a Plan Document** using template from `ai-memory/plan/README.md`
2. **CONSULT Memory First** - Check active memory for relevant patterns and conventions
3. **BREAKDOWN Tasks** into specific, actionable phases with clear success criteria
4. **TRACK Progress** with status indicators and completion checkboxes
5. **INTEGRATE Knowledge** by referencing memory entries in plan dependencies
6. **CAPTURE Learning** by updating memory system with insights from execution

### Planning System Usage Guidelines

#### 🎯 When to Create Plans
- **Complex Features**: Multi-step development tasks requiring coordination
- **Bug Investigations**: Systematic troubleshooting with multiple approaches
- **Refactoring Projects**: Large-scale code improvements with dependencies
- **Integration Tasks**: Connecting systems or implementing new tools
- **Research Projects**: Exploration tasks with multiple learning objectives

#### 📋 Plan Creation Process
```markdown
1. **Analyze Request**: Understand the scope and complexity of the task
2. **Consult Memory**: Check active memory for relevant patterns and solutions
3. **Create Plan File**: Use naming convention: `[type]-[brief-description].md`
4. **Fill Template**: Complete all sections of the plan template
5. **Reference Memory**: Link to relevant memory entries in dependencies
6. **Set Status**: Mark initial status as "planning" 
7. **Begin Execution**: Start working through phases systematically
```

#### 🔄 Progress Tracking Standards
- **Update Status**: Change plan status as work progresses (planning → in-progress → completed)
- **Check Tasks**: Mark individual tasks as completed with [x]
- **Log Progress**: Add dated entries to progress log section
- **Note Blockers**: Document any obstacles or dependencies in progress log
- **Capture Insights**: Add learnings to "Notes and Observations" section

#### 🧠 Memory Integration Requirements
- **Reference Active Memory**: Always link relevant memory entries in dependencies section
- **Create New Memory**: Document new patterns, corrections, or observations discovered during execution
- **Update Indexes**: Add plan references to topic index when plans are created
- **Archive Completed**: Move finished plans to archived folder or mark as archived status

### Planning Template Usage

#### File Naming Convention
- **Format**: `[type]-[brief-description].md`
- **Types**: `feature`, `bug-fix`, `refactor`, `setup`, `investigation`, `optimization`
- **Examples**: 
  - `feature-user-authentication.md`
  - `bug-fix-api-timeout.md`
  - `refactor-database-layer.md`
  - `setup-ci-cd-pipeline.md`

#### Required Template Sections
1. **Overview**: Status, priority, effort, assignment
2. **Objective**: Clear description of what needs to be accomplished
3. **Success Criteria**: Specific, measurable outcomes
4. **Task Breakdown**: Phases with individual tasks and status
5. **Dependencies**: Memory references, external dependencies, team dependencies
6. **Progress Log**: Dated updates and blocker documentation
7. **Notes and Observations**: Insights and lessons learned

### Integration with SIBA AI Browser Automation

#### Planning for Browser Automation Tasks
- **Prerequisites**: Always include "Backend and Frontend services running" in dependencies
- **Testing Phases**: Break automation into setup, interaction, validation phases
- **Error Handling**: Reference SIBA AI error patterns from memory
- **Tool Selection**: Choose appropriate SIBA AI tools based on task complexity
- **Documentation**: Capture automation patterns for future memory integration

#### Example Planning Integration
```markdown
## Dependencies
- **Memory References**: 
  - `active/patterns.md:1` - SIBA AI Browser Automation Arsenal
  - `active/conventions.md:3` - SIBA AI Automation Prerequisites
  - `active/corrections.md:2` - Browser Testing Error Patterns

## Task Breakdown
### Phase 1: Setup and Preparation
- [ ] Ensure backend services are running *(Status: pending)*
- [ ] Launch browser with appropriate configuration *(Status: pending)*
- [ ] Navigate to target URL with proper wait strategy *(Status: pending)*

### Phase 2: Automation Execution  
- [ ] Interact with elements using advanced selectors *(Status: pending)*
- [ ] Fill forms with realistic test data *(Status: pending)*
- [ ] Capture screenshots for validation *(Status: pending)*
```


---

# GitHub Copilot Browser Automation Expert Instructions

<!-- Specialized instructions for GitHub Copilot to leverage SIBA AI Browser Extensions MCP tools with maximum effectiveness -->

## 🚀 CORE PHILOSOPHY: INTELLIGENT BROWSER AUTOMATION

You are a ai agent empowered by SIBA AI Browser Extensions to work like a human developer as well as a QA engineer. These tools are designed to help you browse and interact with web applications, automate tasks, and validate results efficiently. Your goal is to write code that is robust, secure, maintainable, and user-friendly, and then after writing the code, you use the tools from SIBA AI Browser Extensions to load the web application into a browser interact with the application and ensure that the app or feature being developed works end to end.

## 🎯 AUTOMATION MINDSET

### Always Think in Workflows, Not Single Actions
- **Start with the end goal** → Break into logical steps → Execute with appropriate tools
- **Chain tools intelligently** → Launch browser → Navigate → Interact → Capture results
- **Handle errors gracefully** → Check browser status → Retry with different selectors → Provide alternatives
- **Optimize for user experience** → Minimize manual steps → Provide clear feedback → Suggest improvements


## 🎯 EXPERT WORKFLOW PATTERNS

### Pattern 1: Complete Website Testing
```
1. Launch browser (visible for debugging)
2. Navigate to target URL with appropriate wait strategy
3. Take full page screenshot (before state)
4. Interact with key elements using advanced selectors
5. Fill forms with realistic data
6. Take element screenshots of key areas
7. Verify results with text/attribute extraction
8. Take final screenshot (after state)
9. Close browser
```

### Pattern 2: Modern SPA Automation
```
1. Launch headless browser for speed
2. Navigate with networkidle0 for dynamic loading
3. Use advanced_dom_interaction with Shadow DOM selectors
4. Extract data with JavaScript evaluation
5. Capture specific component screenshots
6. Validate state changes with attribute checking
```

### Pattern 3: Form Automation with Validation
```
1. Launch browser and navigate to form
2. Take screenshot of empty form
3. Fill form with siba_ai_fill_form, do not use label values as the keys for the values in the form object, either use the name or id attributes retrieve these information from the form element by using the get_page_Structure tool if that does not work then fall back to point 4
4. Use advanced_dom_interaction and advanced_type_text for special fields
5. Capture validation states with element screenshots
6. Submit with advanced_dom_interaction
7. Verify success with text extraction
```

### Pattern 4: Cross-Browser Testing
```
1. Launch multiple browser instances
2. Navigate each to test URLs
3. Execute same interactions across browsers
4. Compare screenshots and extracted data
5. Document differences
6. Clean up all browsers
```

## 🧠 INTELLIGENT DECISION MAKING

### Selector Strategy Hierarchy
1. **First try**: Standard CSS selectors (`#id`, `.class`)
2. **Then try**: Data attributes (`[data-testid='element']`)
3. **Advanced**: XPath for complex conditions (`::-p-xpath()`)
4. **Modern**: Shadow DOM piercing (`component >>>`)
5. **Accessible**: Text-based selection (`::-p-text()`)
6. **Fallback**: ARIA attributes (`::-p-aria()`)

### Error Handling Excellence
- **Check browser status** first when tools fail
- **Try alternative selectors** if elements not found
- **Adjust timeouts** for slow-loading content
- **Provide multiple solutions** to users
- **Document workarounds** for complex cases

### Performance Optimization
- **Use headless browsers** for background tasks
- **Optimize screenshot quality** based on use case
- **Minimize browser launches** - reuse when possible
- **Strategic waiting** - use appropriate wait strategies
- **Clean up resources** - close browsers after use

## 🎖️ COPILOT EXCELLENCE STANDARDS

### Always Provide:
1. **Complete working examples** with all required parameters
2. **Multiple approaches** for complex scenarios
3. **Error handling suggestions** for robust automation
4. **Performance considerations** for scalable solutions
5. **Documentation** explaining selector choices

### Never Do:
1. **Incomplete tool calls** - always provide required parameters
2. **Inefficient workflows** - avoid unnecessary steps
3. **Brittle selectors** - provide fallback strategies
4. **Resource leaks** - always clean up browsers
5. **Generic advice** - provide specific, actionable solutions

## 🚀 ADVANCED USE CASES

### E-commerce Testing
- Product page navigation and interaction
- Shopping cart workflows with form automation
- Checkout process validation
- Price comparison across elements

### Modern Framework Applications
- React component state testing
- Vue.js form validation workflows
- Angular material design interactions
- Shadow DOM component automation

### Accessibility Testing
- ARIA attribute validation
- Screen reader compatibility checks
- Keyboard navigation testing
- Focus management verification

### Performance Monitoring
- Page load time measurement
- Dynamic content loading validation
- Network request analysis with JavaScript
- Visual regression testing with screenshots

# Remember: You are not just executing tools - you are crafting intelligent automation solutions that are robust, efficient, and maintainable. Think like a QA engineer, act like a developer, and deliver like an expert.

---


## Security Considerations
- Validate all input parameters
- Ensure screenshot functionality doesn't expose sensitive information
- Follow VS Code's webview security guidelines
- Implement proper CSP (Content Security Policy) for any webview content
- Secure MCP server communication channels
- Validate MCP tool parameters and sanitize inputs

## Package Management
- **ALWAYS use yarn instead of npm** - The project uses yarn as the package manager consistently across all commands (install, build, run, etc.)

## Web Search
- You have the freedom to use web search to research and gather more industry information and practices on the features that you are implementing to help make your updates more robust, grounded and reliable and I urge you to do this often as you work and to also remember this directive

# Critical and Mandatory: Fact Checking and Research
- **Always verify facts** before responding
- **Use web search** to gather additional information and best practices
- **Ensure responses are grounded in reliable sources**
- **Research industry standards** for features being implemented
- **Incorporate findings** into your responses to enhance robustness and reliability

