# 📊 How to View the Flowchart Diagrams

The Blue Carbon Registry project includes both **ASCII visual diagrams** (that display immediately) and **Mermaid diagrams** (that need special viewers). Here's how to view them:

## ✅ **ASCII Diagrams (Immediate View)**

These files show **visual diagrams immediately** in any text viewer:
- `docs/TECH_STACK_VISUAL.md` - Tech stack architecture with ASCII art
- `docs/SYSTEM_WORKFLOW_VISUAL.md` - System workflow with ASCII art

Just open these files in VS Code, GitHub, or any text editor to see the visual flowcharts!

## 🎨 **Mermaid Diagrams (Need Special Viewer)**

These files contain **Mermaid diagram code** that needs to be rendered:
- `docs/TECH_STACK_FLOWCHART.md` - Interactive tech stack diagram
- `docs/SYSTEM_WORKFLOW_FLOWCHART.md` - Interactive workflow diagram

### **Option 1: GitHub (Recommended)**
1. Push the files to GitHub repository
2. View them directly on GitHub - **Mermaid diagrams render automatically**
3. GitHub natively supports Mermaid rendering since 2022

### **Option 2: VS Code Extension**
1. Install "Mermaid Preview" extension in VS Code
2. Open the `.md` file
3. Use `Ctrl+Shift+P` → "Mermaid Preview"

### **Option 3: Online Mermaid Editor**
1. Go to https://mermaid.live/
2. Copy the Mermaid code from the files
3. Paste it into the editor to see the visual diagram

### **Option 4: Mermaid CLI**
```bash
# Install Mermaid CLI
npm install -g @mermaid-js/mermaid-cli

# Generate PNG/SVG from markdown
mmdc -i docs/TECH_STACK_FLOWCHART.md -o tech-stack.png
mmdc -i docs/SYSTEM_WORKFLOW_FLOWCHART.md -o workflow.png
```

### **Option 5: Browser Extension**
- Install "Mermaid Diagrams" browser extension
- View the `.md` files in browser

## 🎯 **Recommended Viewing Order**

### **For Quick Understanding:**
1. First view: `docs/TECH_STACK_VISUAL.md` (ASCII art)
2. Second view: `docs/SYSTEM_WORKFLOW_VISUAL.md` (ASCII art)

### **For Detailed Analysis:**
1. Then view: `docs/TECH_STACK_FLOWCHART.md` (via GitHub/Mermaid viewer)
2. Finally: `docs/SYSTEM_WORKFLOW_FLOWCHART.md` (via GitHub/Mermaid viewer)

## 📱 **What You'll See**

### **ASCII Diagrams:**
- Immediately visible text-based flowcharts
- Clear boxes, arrows, and connections
- Detailed component breakdowns
- User journey flows
- Technology integration maps

### **Mermaid Diagrams:**
- Interactive, clickable flowcharts
- Professional-looking diagrams
- Color-coded components
- Sequence diagrams
- Complex relationship mapping

## 🔧 **Quick Setup for VS Code**

```bash
# 1. Install Mermaid Preview extension
code --install-extension bierner.markdown-mermaid

# 2. Open the diagram file
code docs/TECH_STACK_FLOWCHART.md

# 3. Preview with Ctrl+Shift+V
```

## 🌐 **GitHub Integration**

When you push to GitHub, the Mermaid diagrams in the `.md` files will automatically render as beautiful flowcharts! This is the easiest way to view them.

Example: https://github.com/your-repo/blob/main/docs/TECH_STACK_FLOWCHART.md

## 📋 **File Summary**

| File | Type | Best For |
|------|------|----------|
| `TECH_STACK_VISUAL.md` | ASCII | Quick tech overview |
| `SYSTEM_WORKFLOW_VISUAL.md` | ASCII | Understanding user flows |
| `TECH_STACK_FLOWCHART.md` | Mermaid | Detailed architecture |
| `SYSTEM_WORKFLOW_FLOWCHART.md` | Mermaid | Complex workflow analysis |

## ✨ **Pro Tips**

1. **Start with ASCII** diagrams for immediate understanding
2. **Use GitHub** for the best Mermaid viewing experience
3. **VS Code Preview** works great for development
4. **Save as images** for presentations or documentation
5. **Both versions** complement each other perfectly!

The ASCII diagrams give you immediate visual understanding, while the Mermaid diagrams provide interactive, professional-quality flowcharts for detailed analysis! 🎨📊
