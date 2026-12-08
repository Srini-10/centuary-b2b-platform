# Third-Party Wrapper Information

This package provides service management integration for Windows environments using standard service wrapper utilities.

### 1. WinSW (Windows Service Wrapper)
- **Project:** https://github.com/winsw/winsw
- **License:** MIT License
- **Usage:** Provides service lifecycle management, 10MB rolling log rotation, auto-restart on process termination, and XML-based configuration (`CentuaryTallyConnector.xml`).

### 2. NSSM (Non-Sucking Service Manager)
- **Project:** https://nssm.cc
- **License:** Public Domain
- **Usage:** Alternative command-line service manager for Windows environments.

*Note: All scripts and XML configurations provided in this repository are designed according to Windows Service specifications, but have not been executed on a physical Windows machine in this macOS development environment. Testing on client hardware is required prior to production go-live.*
