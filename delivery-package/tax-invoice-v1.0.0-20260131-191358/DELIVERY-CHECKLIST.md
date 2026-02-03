# Delivery Checklist

## Pre-Delivery Verification

### Frontend Binary
- [ ] Build successful (\dist/\ contains files)
- [ ] No source code (\src/\) included
- [ ] No \
ode_modules/\ included
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested in browser/local server
- [ ] Size reasonable (< 50 MB uncompressed)

### Backend Binary (No Source - for Tester)
- [ ] No source code (\src/\ not included)
- [ ] Bundled app present (\dist/app.js\)
- [ ] Migrations present (\migrations/*.sql\)
- [ ] Migration runner present (\scripts/run-migrate.js\)
- [ ] Production dependencies installed (\
ode_modules/\)
- [ ] No \.env\ with real credentials (only \.env.example\)
- [ ] Documentation present (README.md, DEPLOYMENT.md)
- [ ] Tested: migrations run successfully
- [ ] Tested: server starts (\
pm start\)
- [ ] Size reasonable (< 150 MB uncompressed)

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
- [ ] INSTALLATION-GUIDE.md
- [ ] QUICK-START.md
- [ ] BINARY-PREPARATION-GUIDE-TH.md
- [ ] README.md (this package)
- [ ] CHANGELOG.md (if available)
- [ ] mssql-schema.sql (if available)
- [ ] NOTIFY-SETTINGS.md
- [ ] AUTH-PROVIDER-CONFIG.md
- [ ] api-spec.yaml
- [ ] migrations/007_add_request_document.sql

## Final Steps

- [ ] All files verified
- [ ] Documentation reviewed
- [ ] Package tested by recipient (if possible)
- [ ] Delivery method confirmed
- [ ] Version number confirmed: **1.0.0**
- [ ] Build date confirmed: **20260131-191358**

---

**Checked by:** _________________  
**Date:** _________________  
**Notes:** _________________
