# BCL HR & Compliance 360°
## Enterprise HRMS, Indian Payroll & Labour Compliance Automation Platform
**Developed for: BCL Secure Premises Pvt. Ltd.**

A comprehensive, production-ready enterprise HRMS, multi-state statutory compliance engine, AI-powered payroll audit system, and OCR attendance processing platform built specifically for Indian labour regulations, facility management, and security operations.

---

## 🚀 Quick Start for Developers

### Prerequisites
- **Node.js**: v18.x, v20.x, or v22.x
- **npm**: v9+ or v10+ (or yarn / pnpm)

### Setup & Run in 3 Steps

1. **Extract & Install Dependencies**
   ```bash
   cd bcl-hrms-source-code
   npm install
   ```

2. **Start Local Development Server**
   ```bash
   npm run dev
   ```
   Open your browser at: **`http://localhost:3000`**

3. **Build for Production**
   ```bash
   npm run build
   npm start
   ```

---

## 📦 Key System Modules

1. **Data Source Integration Engine**
   - **Excel / Register Upload**: XLSX, XLS, CSV parsing with smart header auto-mapping and validation.
   - **Direct ERP Connector**: Integration with SAP ERP, Oracle PeopleSoft, Microsoft Dynamics 365, Tally Prime.
   - **Cloud Server / REST API**: Secure token-authenticated webhook and cloud database polling.

2. **2026 Indian Payroll & Statutory Engine**
   - **Code on Wages Definition**: Wage = Basic + DA + Retaining Allowance. 50% capping rule strictly applied.
   - **EPF Ceiling Update**: Configured for the ₹25,000 ceiling revision (12% employee / employer split across EPF 3.67%, EPS 8.33%, EDLI 0.50%, Admin 0.50%).
   - **ESIC Contribution**: ₹21,000 gross wage threshold (0.75% employee, 3.25% employer).
   - **State-Wise Minimum Wages**: Real-time validation across Central Spheres, Delhi, Haryana, Maharashtra, Karnataka, etc.
   - **Professional Tax (PT) & Labour Welfare Fund (LWF)**: State-specific slabs and deduction rules.

3. **Payroll Audit & Observation Intelligence**
   - Automated forensic check for:
     - Minimum wage shortfall & VDA arrears
     - Overtime underpayment (Section 14 & 59 2x rate enforcement)
     - PF & ESIC wage capping & deduction anomalies
     - Ghost employees & duplicate bank accounts / PAN / Aadhaar
     - Leave without pay (LWP) and muster roll discrepancies
   - Financial exposure quantification, legal penalty citations, and corrective action workflows.
   - Comprehensive Excel report generation.

4. **Attendance OCR & Muster Roll Recognition**
   - In-browser OCR extraction from scanned muster roll PDFs and JPG/PNG photos.
   - Fuzzy matching of employee codes and attendance codes (P, A, WO, PH, HD, OT).
   - Direct reconciliation with biometric punch data.

5. **State-Wise CLRA & Statutory Registers Automation**
   - Forms for Central Sphere, Delhi, Haryana, Maharashtra, Karnataka, UP, and Tamil Nadu.
   - Muster Roll (Form XVI), Wage Register (Form XVII), Register of Overtime (Form XXIII), Register of Advances/Fines (Forms XX/XXI), Wage Slips (Form XIX), and Unified Labour Code registers.

6. **Statutory Challan & ECR Reconciliation**
   - TRRN challan tracking, Electronic Challan-cum-Return (ECR) text generation, and ESIC monthly return verification.

7. **Native Windows Desktop & Android Mobile PWA**
   - Progressive Web App (PWA) manifest with offline service worker.
   - Installable on Windows (borderless window, taskbar pin) and Android (APK-like standalone home-screen app).

---

## 🛠️ Project Architecture

```
/
├── public/                 # Static assets, PWA manifest, service worker, icons
│   ├── manifest.json       # Web App Manifest for Android & Windows
│   ├── sw.js               # Offline Service Worker cache
│   └── icons/              # App icons (192x192, 512x512)
├── src/
│   ├── components/         # Modular React UI views & modal dialogs
│   │   ├── Navbar.tsx      # Multi-zone responsive navigation & device switcher
│   │   ├── DataSourceCenter.tsx # Three independent data input connectors
│   │   ├── PayrollProcessingView.tsx # Payroll calculation & wage slips
│   │   ├── PayrollAuditIntelligenceView.tsx # AI audit & observation engine
│   │   ├── AttendanceOcrView.tsx # Attendance PDF/image OCR scanner
│   │   ├── StatutoryRegistersView.tsx # State-wise CLRA & statutory forms
│   │   ├── ReconciliationView.tsx # EPF ECR, ESIC, PT, and Challan audit
│   │   ├── PWAInstallModal.tsx # Windows Desktop & Android installer
│   │   └── ...
│   ├── data/
│   │   ├── mockData.ts     # Realistic master records, rates, and test sets
│   │   └── statutoryRegistersData.ts # Legal register definitions by state
│   ├── hooks/              # Custom React hooks (PWA installation, offline)
│   ├── types/              # Full TypeScript schemas for employees, payroll, rules
│   ├── App.tsx             # Root application orchestrator
│   └── main.tsx            # Application entrypoint
├── server.js               # Node.js Express production server
├── vite.config.ts          # Vite build & bundler configuration
└── package.json            # NPM dependencies & scripts
```

---

## 🔒 Security & Compliance
- Data is processed securely in client-authoritative and enterprise server sessions.
- No third-party ad tracking or external telemetry.
- Ready for deployment to AWS, GCP Cloud Run, Azure App Service, or private enterprise servers.

---
*Maintained for BCL Secure Premises Pvt. Ltd.*
