# FlowMind AI — Architecture

## Stack
- **Frontend**: React 18, ReactFlow 11, Zustand, Axios, Vite
- **Backend**: Node.js, Express, node-cron, PDFKit, OpenRouter API
- **AI**: OpenRouter (mistral-7b-instruct:free default, swappable)

## Folder Structure
```
flowmind-v2/
├── frontend/
│   └── src/
│       ├── App.jsx                    # Root layout + routing
│       ├── main.jsx
│       ├── index.css
│       ├── store/
│       │   └── useFlowStore.js        # Zustand global state
│       ├── services/
│       │   └── api.js                 # Axios wrappers
│       ├── components/
│       │   ├── Topbar.jsx
│       │   ├── Sidebar.jsx
│       │   ├── OutputPanel.jsx
│       │   └── ScheduleModal.jsx
│       ├── nodes/
│       │   ├── LogNode.jsx
│       │   ├── ColorNode.jsx
│       │   ├── HttpNode.jsx
│       │   ├── DelayNode.jsx
│       │   ├── ConditionNode.jsx
│       │   ├── ScheduleNode.jsx
│       │   └── AIAgentNode.jsx
│       ├── chatbot/
│       │   └── ChatBot.jsx
│       └── estimation/
│           ├── EstimationWizard.jsx   # Interactive Q&A
│           ├── FPACalculator.js       # FPA equations
│           └── UCPCalculator.js       # UCP equations
│
└── backend/
    ├── server.js
    ├── routes/
    │   ├── flowRoutes.js
    │   ├── agentRoutes.js
    │   ├── scheduleRoutes.js
    │   └── estimationRoutes.js
    ├── controllers/
    │   ├── flowController.js
    │   ├── agentController.js
    │   ├── scheduleController.js
    │   └── estimationController.js
    ├── services/
    │   ├── agentService.js            # OpenRouter + tool dispatch
    │   └── schedulerService.js        # node-cron manager
    ├── tools/
    │   └── agentTools.js              # All 12 tool definitions
    ├── engines/
    │   └── flowEngine.js              # Topological sort executor
    ├── calculators/
    │   ├── fpaCalculator.js           # FPA equations
    │   └── ucpCalculator.js           # UCP equations
    └── pdf/
        └── reportGenerator.js         # PDFKit report
```

## API Surface
| Method | Path | Description |
|--------|------|-------------|
| GET | /api/flows | List all flows |
| POST | /api/flows | Create flow |
| GET | /api/flows/:id | Get flow |
| PUT | /api/flows/:id | Update flow |
| DELETE | /api/flows/:id | Delete flow |
| POST | /api/flows/:id/run | Execute flow |
| POST | /api/agent/chat | AI agent chat |
| GET | /api/agent/tools | List tools |
| GET | /api/schedule | List schedules |
| POST | /api/schedule | Create schedule |
| DELETE | /api/schedule/:id | Delete schedule |
| PATCH | /api/schedule/:id/toggle | Pause/resume |
| POST | /api/estimation/fpa | Calculate FPA |
| POST | /api/estimation/ucp | Calculate UCP |
| POST | /api/estimation/report | Generate PDF |
