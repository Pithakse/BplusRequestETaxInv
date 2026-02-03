# Delivery Checklist

## Pre-Delivery Verification

### Frontend Binary
- [ ] Build successful (\dist/\ contains files)
- [ ] No source code (\src/\) included
- [ ] No \
ode_modules/\, no \package.json\ included
- [ ] web.config present (IIS SPA rewrite)
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested in browser/local server
- [ ] Size reasonable (< 50 MB uncompressed)

### Backend Binary (No Source - for Tester)
- [ ] No source code (\src/\ not included)
- [ ] No \
ode_modules/\ (recipient runs npm ci after extract)
- [ ] Bundled app present (\dist/app.js\)
- [ ] Migrations present (\migrations/*.sql\)
- [ ] Migration runner present (\scripts/run-migrate.js\)
- [ ] package.json, package-lock.json present
- [ ] No \.env\ with real credentials (only \.env.example\)
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested: npm ci, migrations, server starts
- [ ] Size reasonable (< 50 MB uncompressed without node_modules)

### Security
- [ ] No credentials hardcoded
- [ ] No \.env\ files with real values
- [ ] No \.git/\ directory
- [ ] No log files (\*.log\)
- [ ] No temporary files (\*.tmp\, \*.bak\)

### Documentation
- [ ] README.md present and accurate
- [ ] DEPLOYMENT.md present in both packages
- [ ] Installation guide included
- [ ] Version information correct
- [ ] Build date correct

### ZIP Files
- [ ] Frontend ZIP created: \$FrontendZipName\
- [ ] Backend ZIP created: \$BackendZipName\
- [ ] ZIP files extract successfully
- [ ] File sizes reasonable

## Delivery Package Contents

- [ ] Frontend ZIP file
- [ ] Backend ZIP file
- [ ] USER-MANUAL.md
- [ ] TESTING-GUIDE.md
- [ ] INSTALLATION-GUIDE.md
- [ ] INSTALLATION-GUIDE-IIS-MSSQL.md
- [ ] QUICK-START.md
- [ ] BINARY-PREPARATION-GUIDE-TH.md
- [ ] README.md (this package)
- [ ] DELIVERY-CHECKLIST.md (this file)
- [ ] CHANGELOG.md (if available)
- [ ] mssql-schema.sql (if available)
- [ ] NOTIFY-SETTINGS.md
- [ ] AUTH-PROVIDER-CONFIG.md
- [ ] api-spec.yaml
- [ ] migrations/ (001-009)

## Final Steps

- [ ] All files verified
- [ ] Documentation reviewed
- [ ] Package tested by recipient (if possible)
- [ ] Delivery method confirmed
- [ ] Version number confirmed: **1.5.0**
- [ ] Build date confirmed: **20260201-181141**

---

**Checked by:** _________________  
**Date:** _________________  
**Notes:** _________________
