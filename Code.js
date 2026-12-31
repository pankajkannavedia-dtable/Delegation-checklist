// ═══════════════════════════════════════════════════════════════════════════
// SURGENESIS DELEGATION ERP — CENTRALIZED Code.gs
// Single Sheet + Single Drive link. FMS removed. 3-tier roles. SPA shell.
// ═══════════════════════════════════════════════════════════════════════════

// ─── CONFIG — the ONLY place with IDs/links ─────────────────────────────────
const CONFIG = {
  MAIN_SHEET_ID:     '1ey1YEwx6XCjw4aXMQrQV4otqCHLYdOq_-W8Vl1t4s14',
  UPLOAD_FOLDER_ID:  '1D4DYk6VbPFYh6L1QNVmnPx5Y0awC4EPm',
  LOGO_URL:          'https://vibgyorpoly.com/wp-content/uploads/2026/08/Web-Logo-PNG-scaled-e1785992131299-1024x821.png',
  BRAND_NAME:        'VIBGYOR Poly Additives',
  BRAND_SUB:         'Delegation ERP',
  HUB_URL:           'https://script.google.com/a/macros/vibgyorpoly.com/s/AKfycbxTx2q9ri1BFTnKXEW17euSr-3dNHCzfzRh9zZgbRRZS4qHa2bMRDJyEeMOOzQSAbde/exec',

  // ══════════════════════════════════════════════════════════════════════
  // HELP TICKET SYSTEM — separate Apps Script project, auto-login pass-through.
  // Fill these three in once you have them; auto-login stays disabled
  // (falls back to a manual-login message) until all three are set.
  // ══════════════════════════════════════════════════════════════════════
  HELP_TICKET_WEBAPP_URL:    'PASTE_HELP_TICKET_DEPLOYED_WEBAPP_URL_HERE',   // still needed — the /exec deployment URL of that project (Deploy > Manage deployments in its Apps Script editor)
  HELP_TICKET_AUTH_SHEET_ID: '1ey1YEwx6XCjw4aXMQrQV4otqCHLYdOq_-W8Vl1t4s14', // confirmed from the Help Ticket System's own Code.gs
  HELP_TICKET_AUTH_TAB:      'Auth',


  TABS: {
    MASTER: 'Master', CHECKLIST: 'Checklist', DOERS: 'Doer List',
    DOER_DASH: 'DoerDashboard', SCORECARD: 'ScoreCard', HOLIDAYS: 'Holiday List',
    HELP_TICKETS: 'Help Tickets'
  }
};

// Doer List sheet columns (per your live sheet):
// A=Email  B=Name  C=Role(access string)  D=Mobile  E=System Required  F=Help Ticket Link
const DL_COL = { EMAIL: 0, NAME: 1, ROLE: 2, MOBILE: 3, SYSTEM: 4, HELP_LINK: 5 };

function ss_()            { return SpreadsheetApp.openById(CONFIG.MAIN_SHEET_ID); }
function sheet_(name)     { const s = ss_().getSheetByName(name); if (!s) throw new Error('Sheet not found: ' + name); return s; }
function appUrl_()        { return ScriptApp.getService().getUrl(); }        // single dynamic URL everywhere

// Exposed to the client because window.location.href inside the sandboxed
// HtmlService iframe does NOT return the real published web app URL — only
// the server can reliably provide it via ScriptApp.getService().getUrl().
function getAppUrl() { return appUrl_(); }
function uploadFolder_()  { return DriveApp.getFolderById(CONFIG.UPLOAD_FOLDER_ID); }


// ═══════════════════════════════════════════════════════════════════════════
// SPA ENTRY POINT — one shell, no ?page= reloads. Tab switching is client-side.
// ═══════════════════════════════════════════════════════════════════════════

const SESSION_KEY_PREFIX = 'session_';
const SESSION_TTL_SEC = 600;
const SESSION_TTL_MS  = SESSION_TTL_SEC * 1000;

// Logged-in Google user (works when deployed "Execute as: Me" + "Anyone within vibgyorpoly.com")
function activeEmail_() {
  try { return (Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; }
}
function sessionKey_() { return SESSION_KEY_PREFIX + activeEmail_(); }


// ── SPA ENTRY POINT — opened directly (iframe), no login, no SSO ──
function doGet(e) {
  const p = (e && e.parameter) ? e.parameter : {};
  const user = getUserSession();
  if (!user) {
    const em = activeEmail_();
    return renderMessage_(em
      ? 'Your email (' + em + ') is not in the Doer List of this system. Ask the admin to add it.'
      : 'Could not read your Google account. Please sign in with your @vibgyorpoly.com account and open again.');
  }
  const pg = String(p.page || '').toLowerCase();
  const module = pg === 'checklist' ? 'checklist' : (pg === 'helpticket' ? 'helpticket' : 'delegation');
  return renderShell_(module, p.embed === '1');
}

function renderShell_(module, embed) {
  const t = HtmlService.createTemplateFromFile('Shell');
  t.module = module || '';
  t.embed = embed ? '1' : '';
   t.hubUrl = (CONFIG.HUB_URL && CONFIG.HUB_URL.indexOf('PASTE_') !== 0) ? CONFIG.HUB_URL : '';
  return t.evaluate()
    .setTitle(CONFIG.BRAND_SUB + ' | ' + CONFIG.BRAND_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setFaviconUrl(CONFIG.LOGO_URL)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function renderMessage_(msg) {
  const safe = String(msg || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  const html = '<!DOCTYPE html><html><head><base target="_top"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="font-family:Arial,sans-serif;background:#F4F6FB;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:16px">' +
    '<div style="background:#fff;border:1px solid #E8ECF4;border-radius:14px;padding:28px 30px;max-width:420px;text-align:center;box-shadow:0 4px 16px rgba(28,38,87,.08)">' +
    '<h2 style="color:#262262;font-size:18px;margin:0 0 10px">Unable to open</h2>' +
    '<p style="color:#4A5070;font-size:14px;line-height:1.5;margin:0">' + safe + '</p></div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(CONFIG.BRAND_SUB)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}




// Used by Shell.html to pull in each tab's markup once, client-side toggled after that.
// Uses createTemplateFromFile so any <?= ?> / <?!= ?> scriptlets inside tab files
// (e.g. <?!= includeUserData(); ?>) are evaluated, exactly as they were when each
// page was served standalone.
function getTabHtml(tabName) {
  const allowed = ['Index', 'DoerDashboard', 'ScoreCard', 'Checklist', 'Setting', 'HelpTicket'];
  if (allowed.indexOf(tabName) === -1) throw new Error('Unknown tab: ' + tabName);
  return HtmlService.createTemplateFromFile(tabName).evaluate().getContent();
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}


function setUserSession(userData) {
  try {
    userData.timestamp = new Date().toISOString();
    // Script cache only. PropertiesService persistence is deliberately gone —
    // it outlived the TTL and survived browser restarts, so the login screen
    // was permanently bypassed.
    CacheService.getScriptCache().put(sessionKey_(), JSON.stringify(userData), SESSION_TTL_SEC);
    return true;
  } catch (error) { console.error('Error storing session:', error); return false; }
}

function getUserSession() {
  try {
    if (!activeEmail_()) return null;
    const payload = CacheService.getScriptCache().get(sessionKey_());
    if (!payload) return buildSessionFromActiveUser_();
    const session = JSON.parse(payload);
    if (session.timestamp && (new Date() - new Date(session.timestamp)) > SESSION_TTL_MS) {
      clearUserSession();
      return buildSessionFromActiveUser_();
    }
    return session;
  } catch (error) { console.error('Error retrieving session:', error); return null; }
}

function clearUserSession() {
  try {
    CacheService.getScriptCache().remove(sessionKey_());
    // Clean up any stale sessions written by the previous implementation.
    try { CacheService.getUserCache().remove('session_token'); } catch (e) {}
    try { PropertiesService.getUserProperties().deleteProperty('session_token'); } catch (e) {}
    return true;
  } catch (error) { console.error('Error clearing session:', error); return false; }
}

// Role string comes directly from Column C on the Doer List sheet.
// "Admin Login with Full Access"  -> ADMIN_FULL
// "Admin Login with View Access"  -> ADMIN_VIEW
// "TL" / "Team Lead"              -> TL
// anything else / "Doer"          -> DOER
function getUserAccessLevel(roleText) {
  const r = (roleText || '').toString().trim().toLowerCase();
  if (r === 'admin login with full access') return 'ADMIN_FULL';
  if (r === 'admin login with view access') return 'ADMIN_VIEW';
  if (r === 'admin' || r === 'administrator' || r === 'md') return 'ADMIN_FULL'; // legacy fallback
  if (r === 'tl' || r === 'team lead' || r === 'teamlead') return 'TL';
  return 'DOER';
}

// Convenience: can this session write/edit/delete?
function canEdit_(userSession) {
  if (!userSession) return false;
  const lvl = getUserAccessLevel(userSession.role);
  return lvl === 'ADMIN_FULL' || lvl === 'TL'; // TL keeps existing write scope; ADMIN_VIEW cannot write
}

function includeUserData() {
  const userData = getUserSession();
  return userData ? JSON.stringify(userData) : 'null';
}

// Client-side nav/UI can call this once instead of re-deriving role logic per page.
function getMyAccessInfo() {
  const u = getUserSession();
  if (!u) return { loggedIn: false };
  return {
    loggedIn: true,
    name: u.name,
    email: u.email,
    role: u.role,
    accessLevel: u.accessLevel || getUserAccessLevel(u.role),
    canEdit: canEdit_(u),
    helpTicketLink: u.helpTicketLink || ''
  };
}


// ═══════════════════════════════════════════════════════════════════════════
// MASTER / DELEGATION
// ═══════════════════════════════════════════════════════════════════════════
function getData() {
  const sheet = sheet_(CONFIG.TABS.MASTER);
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  // --- NAYA CODE: Yahan blank rows filter ho jayengi jisme Task ID (Column B / Index 1) khali hai ---
  const validData = data.slice(1).filter(function(row) {
    return row[1] && row[1].toString().trim() !== '';
  });

  return validData.map(function(row) {
    const newRow = row.slice();
    for (let i = 0; i < newRow.length; i++) {
      if (newRow[i] instanceof Date) {
        newRow[i] = Utilities.formatDate(newRow[i], Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
      }
    }
    return newRow;
  });
}

function assignTaskWithAttachments(taskData) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, error: 'View-only access: you cannot assign tasks.' };
  if (!taskData || !String(taskData.dueDate || '').trim()) {
    return { success: false, error: 'Due date is required. Please select a due date.' };
  }

  const sheet = sheet_(CONFIG.TABS.MASTER);
  const timestamp = new Date();
  const taskId = "Task/" + timestamp.getTime().toString().slice(-6);

   let fileUrls = [];
  // Agar client ne pehle se upload karke URLs bhej diye hain (bulk assign ke
  // liye — ek hi file baar-baar upload na ho), toh unhe seedha use karo.
  if (taskData.preUploadedFileUrls && taskData.preUploadedFileUrls.length > 0) {
    fileUrls = taskData.preUploadedFileUrls.slice();
  } else if (taskData.attachments && taskData.attachments.length > 0) {
    const folder = uploadFolder_();
    taskData.attachments.forEach(function(file) {
      const decoded = Utilities.base64Decode(file.data);
      const blob = Utilities.newBlob(decoded, file.type, file.name);
      fileUrls.push(folder.createFile(blob).getUrl());
    });
  }

  let voiceUrl = "";
  if (taskData.preUploadedVoiceUrl) {
    voiceUrl = taskData.preUploadedVoiceUrl;
  } else if (taskData.voiceNote && taskData.voiceNote.data) {
    const folder = uploadFolder_();
    const decodedVoice = Utilities.base64Decode(taskData.voiceNote.data);
    const voiceBlob = Utilities.newBlob(decodedVoice, taskData.voiceNote.type, taskData.voiceNote.name);
    voiceUrl = folder.createFile(voiceBlob).getUrl();
  }

  const email = getDoerEmail(taskData.doerName);

  const columnB = sheet.getRange("B:B").getValues();
  let targetRow = 0;
  for (let i = 1; i < columnB.length; i++) {
    if (!columnB[i][0] || columnB[i][0].toString().trim() === "") { targetRow = i + 1; break; }
  }
  if (targetRow === 0) targetRow = columnB.length + 1;

  const rowData = [];
  rowData[0]  = timestamp;
  rowData[1]  = taskId;
  rowData[2]  = taskData.assignedBy;
  rowData[3]  = taskData.doerName;
  rowData[4]  = taskData.taskDescription;
  rowData[5]  = "";
  rowData[6]  = "";
  rowData[7]  = "";
  rowData[8]  = taskData.dueDate;
  rowData[9]  = 0;
  rowData[10] = "Pending";
  rowData[11] = "";
  rowData[12] = voiceUrl;
  rowData[13] = fileUrls.join(", ");
  rowData[14] = "";
  rowData[15] = email;
  rowData[16] = taskData.evidenceRequired;
  rowData[17] = "";
  rowData[18] = "";
  rowData[19] = 0;
  rowData[20] = taskData.priority;
  rowData[21] = "";
  rowData[22] = taskData.location || "";
  rowData[23] = taskData.department || taskData.location || "";

  sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);

  try {
    sendTaskNotificationEmail(taskData.doerName, taskId, taskData.taskDescription, taskData.dueDate, voiceUrl, fileUrls, taskData.assignedBy, taskData.priority);
  } catch (emailError) { Logger.log("Email error: " + emailError.toString()); }

  return { success: true, taskId: taskId };
}

function addMDRemarkWithStatus(taskId, newRemark, statusValue) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot add remarks.' };
  try {
    const sheet = sheet_(CONFIG.TABS.MASTER);
    const taskIdColumn = sheet.getRange('B2:B').getValues();
    let rowIndex = -1;
    for (let i = 0; i < taskIdColumn.length; i++) {
      if (String(taskIdColumn[i][0]).trim() === String(taskId).trim()) { rowIndex = i + 2; break; }
    }
    if (rowIndex === -1) throw new Error('Task ID not found: ' + taskId);

    if (statusValue && statusValue.trim() !== '') sheet.getRange(rowIndex, 11).setValue(statusValue);

    const remarkCell = sheet.getRange(rowIndex, 18);
    const currentRemark = remarkCell.getValue();
    const countCell = sheet.getRange(rowIndex, 20);
    const currentCount = countCell.getValue();

    let newCount;
    if (!currentCount) newCount = 1;
    else { newCount = parseInt(currentCount, 10) + 1; if (isNaN(newCount)) newCount = 1; }

    const updatedRemark = (currentRemark && String(currentRemark).trim()) ? currentRemark + '\n' + newRemark : newRemark;
    remarkCell.setValue(updatedRemark);
    countCell.setValue(newCount);
    SpreadsheetApp.flush();

    return { success: true, message: 'MD Remark added successfully' + (statusValue ? ' with status update' : ''), count: newCount };
  } catch (error) {
    Logger.log('Error adding MD Remark: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

function addEARemark(taskId, newRemark) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot add remarks.' };
  try {
    const sheet = sheet_(CONFIG.TABS.MASTER);
    const taskIdColumn = sheet.getRange('B2:B').getValues();
    let rowIndex = -1;
    for (let i = 0; i < taskIdColumn.length; i++) {
      if (String(taskIdColumn[i][0]).trim() === String(taskId).trim()) { rowIndex = i + 2; break; }
    }
    if (rowIndex === -1) throw new Error('Task ID not found: ' + taskId);

    const remarkCell = sheet.getRange(rowIndex, 19);
    const currentRemark = remarkCell.getValue();
    const updatedRemark = (currentRemark && String(currentRemark).trim()) ? currentRemark + '\n' + newRemark : newRemark;
    remarkCell.setValue(updatedRemark);
    SpreadsheetApp.flush();

    return { success: true, message: 'EA Remark added successfully' };
  } catch (error) {
    Logger.log('Error adding EA Remark: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

// Bulk assign ke liye: saari attachments + voice note ek hi call mein upload
// karke unke URLs return karta hai, taaki har doer ke liye dobara upload na ho.
function preUploadTaskFiles(attachments, voiceNote) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, error: 'View-only access.' };
  try {
    const folder = uploadFolder_();
    const fileUrls = [];
    (attachments || []).forEach(function(file) {
      const blob = Utilities.newBlob(Utilities.base64Decode(file.data), file.type, file.name);
      fileUrls.push(folder.createFile(blob).getUrl());
    });
    let voiceUrl = '';
    if (voiceNote && voiceNote.data) {
      const vb = Utilities.newBlob(Utilities.base64Decode(voiceNote.data), voiceNote.type, voiceNote.name);
      voiceUrl = folder.createFile(vb).getUrl();
    }
    return { success: true, fileUrls: fileUrls, voiceUrl: voiceUrl };
  } catch (e) {
    return { success: false, error: e.toString() };
  }
}

function sendTaskNotificationEmail(doerName, taskId, taskDescription, dueDate, voiceNoteLink, attachmentLinks, assignedBy, priority) {
  try {
    const doerListSheet = sheet_(CONFIG.TABS.DOERS);
    const doerData = doerListSheet.getDataRange().getValues();
    let doerEmail = null;
    for (let i = 1; i < doerData.length; i++) {
      if (doerData[i][DL_COL.NAME] === doerName) { doerEmail = doerData[i][DL_COL.EMAIL]; break; }
    }
    if (!doerEmail) { Logger.log('Could not find email for doer: ' + doerName); return false; }

    let formattedDueDate = dueDate;
    if (dueDate instanceof Date) formattedDueDate = Utilities.formatDate(dueDate, Session.getScriptTimeZone(), 'EEE, MMM dd yyyy hh:mm a');

    const priorityColor = { Critical:'#DC2626', High:'#EA580C', Medium:'#D97706', Low:'#16A34A' }[priority] || '#6366F1';
    const priorityBg    = { Critical:'#FEF2F2', High:'#FFF7ED', Medium:'#FFFBEB', Low:'#F0FDF4' }[priority] || '#EEF2FF';
    const appUrl = appUrl_();
    const subject = 'New Task Assigned: ' + taskId;

    let attachmentsHtml = '';
    const hasVoiceNote = voiceNoteLink && voiceNoteLink.trim() !== '';
    const hasAttachments = Array.isArray(attachmentLinks) && attachmentLinks.length > 0;
    if (hasVoiceNote || hasAttachments) {
      attachmentsHtml = '<tr><td style="padding:0 40px 28px;"><div style="background:#F8FAFC;border-radius:12px;padding:18px;border:1px solid #E2E8F0;">' +
        '<p style="margin:0 0 10px;font-size:12px;font-weight:700;color:#374151;text-transform:uppercase;">Attachments</p><div>';
      if (hasVoiceNote) attachmentsHtml += '<a href="' + voiceNoteLink + '" style="display:inline-block;padding:7px 14px;background:#EFF6FF;color:#1D4ED8;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;border:1px solid #BFDBFE;margin-right:8px;">Voice Note</a>';
      if (hasAttachments) attachmentLinks.forEach(function(link, i) {
        if (link && link.trim()) attachmentsHtml += '<a href="' + link + '" style="display:inline-block;padding:7px 14px;background:#F0FDF4;color:#15803D;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;border:1px solid #BBF7D0;margin-right:8px;">File ' + (i + 1) + '</a>';
      });
      attachmentsHtml += '</div></div></td></tr>';
    }

    const body = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head>' +
      '<body style="margin:0;padding:0;background:#F1F5F9;font-family:Arial,sans-serif;">' +
      '<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;"><tr><td align="center">' +
      '<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">' +
      '<tr><td style="background:#1C2657;border-radius:20px 20px 0 0;padding:40px;text-align:center;">' +
      '<h1 style="margin:0 0 6px;font-size:26px;font-weight:800;color:#fff;">New Task Assigned</h1>' +
      '<p style="margin:0;font-size:14px;color:rgba(255,255,255,0.7);">You have a new task waiting for your action</p>' +
      '<div style="margin-top:20px;display:inline-block;background:rgba(255,255,255,0.12);border-radius:30px;padding:6px 18px;"><span style="color:#fff;font-size:13px;font-weight:600;">Task ID: ' + taskId + '</span></div></td></tr>' +
      '<tr><td style="background:#fff;padding:0;"><table width="100%" cellpadding="0" cellspacing="0">' +
      '<tr><td style="padding:32px 40px 0;"><p style="margin:0;font-size:16px;color:#374151;">Hello <strong style="color:#1C2657;">' + doerName + '</strong>,</p>' +
      '<p style="margin:10px 0 0;font-size:14px;color:#6B7280;">A new task has been assigned to you on the <strong>Vibgyor Delegation ERP</strong>.</p></td></tr>' +
      '<tr><td style="padding:22px 40px 0;"><div style="background:' + priorityBg + ';border-left:4px solid ' + priorityColor + ';border-radius:0 10px 10px 0;padding:14px 18px;">' +
      '<span style="font-size:14px;font-weight:700;color:' + priorityColor + ';">' + (priority || 'Normal') + ' Priority Task</span></div></td></tr>' +
      '<tr><td style="padding:22px 40px 0;"><div style="background:#F8FAFC;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">' +
      '<div style="background:#1C2657;padding:14px 20px;"><p style="margin:0;font-size:12px;font-weight:700;color:rgba(255,255,255,0.7);">TASK DETAILS</p></div>' +
      '<table width="100%" cellpadding="0" cellspacing="0"><tr>' +
      '<td style="padding:14px 20px;border-bottom:1px solid #E2E8F0;width:50%;"><p style="margin:0;font-size:11px;color:#9CA3AF;">ASSIGNED BY</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#1F2937;">' + (assignedBy||'N/A') + '</p></td>' +
      '<td style="padding:14px 20px;border-bottom:1px solid #E2E8F0;border-left:1px solid #E2E8F0;"><p style="margin:0;font-size:11px;color:#9CA3AF;">ASSIGNED TO</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;color:#1F2937;">' + doerName + '</p></td></tr>' +
      '<tr><td style="padding:14px 20px;border-bottom:1px solid #E2E8F0;"><p style="margin:0;font-size:11px;color:#9CA3AF;">DUE DATE</p><p style="margin:4px 0 0;font-size:14px;font-weight:600;">' + (formattedDueDate||'Not specified') + '</p></td>' +
      '<td style="padding:14px 20px;border-bottom:1px solid #E2E8F0;border-left:1px solid #E2E8F0;"><p style="margin:0;font-size:11px;color:#9CA3AF;">PRIORITY</p><p style="margin:4px 0 0;"><span style="padding:4px 12px;background:' + priorityBg + ';color:' + priorityColor + ';border-radius:20px;font-size:13px;font-weight:700;">' + (priority||'Normal') + '</span></p></td></tr>' +
      '<tr><td colspan="2" style="padding:14px 20px;"><p style="margin:0;font-size:11px;color:#9CA3AF;">TASK DESCRIPTION</p><p style="margin:8px 0 0;font-size:14px;color:#374151;background:#fff;padding:12px;border-radius:8px;border:1px solid #E2E8F0;">' + taskDescription + '</p></td></tr>' +
      '</table></div></td></tr>' + attachmentsHtml +
      '<tr><td style="padding:28px 40px 36px;text-align:center;"><a href="' + appUrl + '" style="display:inline-block;padding:16px 40px;background:#1C2657;color:#fff;text-decoration:none;border-radius:12px;font-size:15px;font-weight:700;">View Task Dashboard</a></td></tr>' +
      '</table></td></tr><tr><td style="background:#1C2657;border-radius:0 0 20px 20px;padding:24px 40px;text-align:center;">' +
      '<p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#fff;">Vibgyor Delegation ERP</p>' +
      '<p style="margin:0;font-size:11px;color:rgba(255,255,255,0.5);">This is an automated notification. Please do not reply.</p></td></tr></table></td></tr></table></body></html>';

    GmailApp.sendEmail(doerEmail, subject, '', { htmlBody: body });
    return true;
  } catch (error) { Logger.log('Failed to send task notification email: ' + error.toString()); return false; }
}

function sendApprovalRequestEmail(taskId, taskDescription, doerName, assignedByName, dueDate, priority) {
  try {
    const doerListSheet = sheet_(CONFIG.TABS.DOERS);
    const doerData = doerListSheet.getDataRange().getValues();
    let assignerEmail = null;
    for (let i = 1; i < doerData.length; i++) {
      if (doerData[i][DL_COL.NAME] === assignedByName) { assignerEmail = doerData[i][DL_COL.EMAIL]; break; }
    }
    if (!assignerEmail) { Logger.log('Could not find email for assigner: ' + assignedByName); return false; }

    const appUrl = appUrl_();
    const subject = 'Task Completed - Approval Required: ' + taskId;
    const priorityColor = { Critical:'#DC2626', High:'#EA580C', Medium:'#D97706', Low:'#16A34A' }[priority] || '#6366F1';
    const priorityBg    = { Critical:'#FEF2F2', High:'#FFF7ED', Medium:'#FFFBEB', Low:'#F0FDF4' }[priority] || '#EEF2FF';
    const completedAt = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'EEE, MMM dd yyyy hh:mm a');

    const body = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="margin:0;padding:0;background:#F1F5F9;font-family:Arial,sans-serif;">' +
      '<table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;"><tr><td align="center"><table width="600" style="max-width:600px;width:100%;">' +
      '<tr><td style="background:#065F46;border-radius:20px 20px 0 0;padding:40px;text-align:center;">' +
      '<h1 style="margin:0 0 6px;font-size:26px;font-weight:800;color:#fff;">Task Completed!</h1>' +
      '<p style="margin:0;font-size:14px;color:rgba(255,255,255,0.75);">' + doerName + ' completed a task awaiting your approval</p>' +
      '<div style="margin-top:16px;display:inline-block;background:rgba(255,255,255,0.15);border-radius:30px;padding:6px 18px;"><span style="color:#fff;font-size:13px;font-weight:700;">' + taskId + '</span></div></td></tr>' +
      '<tr><td style="background:#fff;padding:28px 40px 36px;"><p style="font-size:14px;color:#6B7280;">Hello <strong>' + assignedByName + '</strong>, please review and take action.</p>' +
      '<div style="background:#F8FAFC;border-radius:12px;border:1px solid #E2E8F0;padding:16px;margin-top:14px;"><p style="margin:0;font-size:14px;color:#374151;">' + taskDescription + '</p>' +
      '<p style="margin:8px 0 0;font-size:12px;color:#9CA3AF;">Due: ' + (dueDate||'N/A') + ' &nbsp;|&nbsp; Completed: ' + completedAt + ' &nbsp;|&nbsp; <span style="color:' + priorityColor + ';font-weight:700;">' + (priority||'Normal') + '</span></p></div>' +
      '<div style="text-align:center;margin-top:24px;"><a href="' + appUrl + '" style="display:inline-block;padding:14px 32px;background:#065F46;color:#fff;text-decoration:none;border-radius:10px;font-weight:700;">Review &amp; Approve</a></div></td></tr>' +
      '<tr><td style="background:#1C2657;border-radius:0 0 20px 20px;padding:20px;text-align:center;"><p style="margin:0;font-size:12px;color:rgba(255,255,255,0.5);">Vibgyor Delegation ERP</p></td></tr>' +
      '</table></td></tr></table></body></html>';

    GmailApp.sendEmail(assignerEmail, subject, '', { htmlBody: body });
    return true;
  } catch (error) { Logger.log('Failed to send approval request email: ' + error.toString()); return false; }
}

function sendTaskApprovedEmail(taskId, doerName, taskDesc, assignedBy, approvedBy, priority) {
  try {
    const doerData = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    let doerEmail = null;
    for (let i = 1; i < doerData.length; i++) if (doerData[i][DL_COL.NAME] === doerName) { doerEmail = doerData[i][DL_COL.EMAIL]; break; }
    if (!doerEmail) return false;
    const appUrl = appUrl_();
    const body = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;">' +
      '<h2 style="color:#065F46;">Task Approved: ' + taskId + '</h2>' +
      '<p>Hello ' + doerName + ', your task was approved by ' + approvedBy + '.</p>' +
      '<p style="background:#F8FAFC;padding:12px;border-radius:8px;border:1px solid #E2E8F0;">' + taskDesc + '</p>' +
      '<a href="' + appUrl + '" style="display:inline-block;margin-top:14px;padding:12px 24px;background:#065F46;color:#fff;text-decoration:none;border-radius:8px;">View Dashboard</a></div>';
    GmailApp.sendEmail(doerEmail, 'Task Approved: ' + taskId, '', { htmlBody: body });
    return true;
  } catch (error) { Logger.log('sendTaskApprovedEmail error: ' + error.toString()); return false; }
}

function sendTaskDisapprovedEmail(taskId, doerName, taskDesc, assignedBy, disapprovedBy, priority, reason) {
  try {
    const doerData = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    let doerEmail = null;
    for (let i = 1; i < doerData.length; i++) if (doerData[i][DL_COL.NAME] === doerName) { doerEmail = doerData[i][DL_COL.EMAIL]; break; }
    if (!doerEmail) return false;
    const appUrl = appUrl_();
    const body = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;">' +
      '<h2 style="color:#991B1B;">Task Disapproved: ' + taskId + '</h2>' +
      '<p>Hello ' + doerName + ', ' + disapprovedBy + ' sent this task back to Pending.</p>' +
      '<p style="background:#FEF2F2;border-left:4px solid #DC2626;padding:12px;border-radius:8px;"><strong>Reason:</strong> ' + reason + '</p>' +
      '<p style="background:#F8FAFC;padding:12px;border-radius:8px;border:1px solid #E2E8F0;">' + taskDesc + '</p>' +
      '<a href="' + appUrl + '" style="display:inline-block;margin-top:14px;padding:12px 24px;background:#1C2657;color:#fff;text-decoration:none;border-radius:8px;">Open Dashboard</a></div>';
    GmailApp.sendEmail(doerEmail, 'Task Disapproved: ' + taskId, '', { htmlBody: body });
    return true;
  } catch (error) { Logger.log('sendTaskDisapprovedEmail error: ' + error.toString()); return false; }
}

function sendTaskReminderEmail(taskId) {
  try {
    const sheet = sheet_(CONFIG.TABS.MASTER);
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) if (String(data[i][1]).trim() === String(taskId).trim()) { rowIndex = i; break; }
    if (rowIndex === -1) return { success: false, message: 'Task not found' };

    const row = data[rowIndex];
    const doerName = row[3], taskDesc = row[4], dueDate = row[5] || row[8] || 'Not set', assignedBy = row[2], priority = row[20] || 'Normal';
    const doerData = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    let doerEmail = null;
    for (let i = 1; i < doerData.length; i++) if (doerData[i][DL_COL.NAME] === doerName) { doerEmail = doerData[i][DL_COL.EMAIL]; break; }
    if (!doerEmail) return { success: false, message: 'Doer email not found' };

    const appUrl = appUrl_();
    const body = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;">' +
      '<h2 style="color:#1C2657;">Reminder: ' + taskId + '</h2>' +
      '<p>Hello ' + doerName + ', ' + assignedBy + ' sent a reminder for this task.</p>' +
      '<p style="background:#F8FAFC;padding:12px;border-radius:8px;border:1px solid #E2E8F0;">' + taskDesc + '</p>' +
      '<p style="color:#DC2626;font-weight:700;">Due: ' + dueDate + '</p>' +
      '<a href="' + appUrl + '" style="display:inline-block;margin-top:14px;padding:12px 24px;background:#1C2657;color:#fff;text-decoration:none;border-radius:8px;">Open Dashboard</a></div>';
    GmailApp.sendEmail(doerEmail, 'Reminder: Task ' + taskId + ' is pending', '', { htmlBody: body });
    return { success: true };
  } catch (error) { Logger.log('sendTaskReminderEmail error: ' + error.toString()); return { success: false, message: error.toString() }; }
}

function getFilenameFromURL(url) {
  try {
    if (!url) return '';
    const urlObj = new URL(url);
    const parts = urlObj.pathname.split('/');
    let fn = parts[parts.length - 1].split('?')[0];
    fn = decodeURIComponent(fn);
    return (!fn || fn === '/') ? '' : fn;
  } catch (e) { return ''; }
}

function isDateSoon(dueDate) {
  try {
    if (!dueDate) return false;
    const d = (typeof dueDate === 'string') ? new Date(dueDate) : dueDate;
    if (!(d instanceof Date)) return false;
    const diffDays = Math.ceil((d.getTime() - new Date().getTime()) / 86400000);
    return diffDays >= 0 && diffDays <= 3;
  } catch (e) { return false; }
}

function getDoerNames() {
  const sheet = sheet_(CONFIG.TABS.DOERS);
  const values = sheet.getRange('A2:B' + sheet.getLastRow()).getValues();
  return values
    .filter(function(r){ return String(r[1]).trim() !== '' && !isDoerHeaderRow_(r[0], r[1]); })
    .map(function(r){ return r[1]; });
}

/* true for a heading / junk row in Doer List (e.g. "Name/PASSWORD", "Email"), so it never shows in a name dropdown */
function isDoerHeaderRow_(email, name) {
  const e = String(email || '').trim().toLowerCase(), n = String(name || '').trim().toLowerCase();
  return /password/.test(n) || /^(name|doer name|full name|names?)$/.test(n) || /^e-?mail/.test(e) || (e !== '' && e.indexOf('@') < 0);
}

function getDoerData() {
  try {
    const userSession = getUserSession();
    if (!userSession) return [];
    
    const accessLevel = userSession.accessLevel || getUserAccessLevel(userSession.role);
    const userName = userSession.name.trim().toLowerCase();
    
    // NAYA LOGIC: Direct MASTER sheet se fetch karo, DoerDashboard tab ki zarurat nahi!
    const masterSheet = sheet_(CONFIG.TABS.MASTER);
    const masterData = masterSheet.getDataRange().getValues().slice(1);

    const filtered = [];
    
    for (let i = 0; i < masterData.length; i++) {
      const row = masterData[i];
      const taskId = row[1];
      const assignedBy = row[2] ? row[2].toString().trim().toLowerCase() : '';
      const assignedTo = row[3] ? row[3].toString().trim().toLowerCase() : '';
      const status = row[10] ? row[10].toString().trim().toLowerCase() : '';
      
      // Khali rows aur 'Completed / Approval Waiting' tasks ko Doer Dashboard pe nahi dikhana
      if (!taskId || taskId === '') continue;
      if (status === 'completed' || status === 'approval waiting') continue;

      let keep = false;
      if (accessLevel === 'ADMIN_FULL' || accessLevel === 'ADMIN_VIEW') {
        keep = true;
      } else if (accessLevel === 'TL') {
        keep = (assignedBy === userName || assignedTo === userName);
      } else {
        keep = (assignedTo === userName);
      }

      if (keep) {
        let plannedDate = row[8] || row[5] || '';
        if (plannedDate instanceof Date && !isNaN(plannedDate)) {
           plannedDate = [String(plannedDate.getDate()).padStart(2,'0'), String(plannedDate.getMonth()+1).padStart(2,'0'), plannedDate.getFullYear()].join('/') +
               ' ' + [String(plannedDate.getHours()).padStart(2,'0'), String(plannedDate.getMinutes()).padStart(2,'0'), String(plannedDate.getSeconds()).padStart(2,'0')].join(':');
        }

        // DoerDashboard.html jaisa format expect karta hai, waise map kar rahe hain
        filtered.push([
          row[1],          // 0: Task ID
          row[2],          // 1: Assigned By
          row[3],          // 2: Assigned To
          row[4],          // 3: Task Description
          plannedDate,     // 4: Planned Date / Due Date
          row[9] || 0,     // 5: Revisions
          row[12] || '',   // 6: Voice Note
          row[13] || '',   // 7: Attachment
          row[16] || '',   // 8: Proof Required
          row[11] || '',   // 9: Reason
          row[17] || '',   // 10: MD Remark (Col R)
          row[18] || ''    // 11: EA Remark (Col S)
        ]);
      }
    }
    return filtered;
  } catch (error) { 
    console.error('Error in getDoerData:', error); 
    return []; 
  }
}

function isValidDate(d) { return d instanceof Date && !isNaN(d); }

function getActiveUserEmail() { return Session.getActiveUser().getEmail(); }

function uploadImageToDrive(fileName, base64Data, mimeType) {
  try {
    if (!base64Data) throw new Error("No image data received.");
    const folder = uploadFolder_();
    const uniqueFileName = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd_HH-mm-ss") + "_" + (fileName || "uploaded_image.png");
    let clean = base64Data;
    if (typeof clean === 'string' && clean.indexOf(",") > -1) clean = clean.split(",")[1];
    const bytes = Utilities.base64Decode(clean);
    const blob = Utilities.newBlob(bytes, mimeType || 'application/octet-stream', uniqueFileName);
    const file = folder.createFile(blob);
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    return file.getUrl();
  } catch (error) { console.error("Error uploading image to Drive:", error); throw new Error(error.message || error.toString()); }
}

function updateTaskDateWithImage(taskId, nextDate, reason, action, isShifted, imageUrl) {
  try {
    const session = getUserSession();
    if (!canEdit_(session) && session && (session.accessLevel === 'ADMIN_VIEW')) {
      return { status: 'error', message: 'View-only access: you cannot update tasks.' };
    }
    const masterSheet = sheet_(CONFIG.TABS.MASTER);
    const data = masterSheet.getDataRange().getValues();
    let taskRow = -1;
    for (let i = 0; i < data.length; i++) if (data[i][1].toString() === taskId.toString()) { taskRow = i + 1; break; }
    if (taskRow === -1) throw new Error("Task ID not found: " + taskId);

    if (imageUrl) masterSheet.getRange(taskRow, 15).setValue(imageUrl);
    const plannedDate = masterSheet.getRange(taskRow, 6).getValue();
    const isEmptyPlannedDate = !plannedDate || plannedDate.toString().trim() === '';

    if (action === 'completed') {
      masterSheet.getRange(taskRow, 11).setValue("Approval Waiting");
      const now = new Date();
      const currentTimestamp = [String(now.getDate()).padStart(2,'0'), String(now.getMonth()+1).padStart(2,'0'), now.getFullYear()].join('/') +
        ' ' + [String(now.getHours()).padStart(2,'0'), String(now.getMinutes()).padStart(2,'0'), String(now.getSeconds()).padStart(2,'0')].join(':');
      masterSheet.getRange(taskRow, 22).setValue(currentTimestamp);
      try {
        sendApprovalRequestEmail(taskId, masterSheet.getRange(taskRow, 5).getValue(), masterSheet.getRange(taskRow, 4).getValue(),
          masterSheet.getRange(taskRow, 3).getValue(), masterSheet.getRange(taskRow, 6).getValue(), masterSheet.getRange(taskRow, 21).getValue());
      } catch (emailError) { Logger.log('Approval email failed: ' + emailError.toString()); }
      return { status: "success", message: "Task marked as completed" + (imageUrl ? " with image" : "") };

    } else if (action === 'shifted') {
      const dateObj = new Date(nextDate);
      const formattedDate = Utilities.formatDate(dateObj, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
      const now = new Date();
      const timestamp = [String(now.getDate()).padStart(2,'0'), String(now.getMonth()+1).padStart(2,'0'), now.getFullYear()].join('/') +
        ' ' + [String(now.getHours()).padStart(2,'0'), String(now.getMinutes()).padStart(2,'0'), String(now.getSeconds()).padStart(2,'0')].join(':');

      if (isEmptyPlannedDate) {
        masterSheet.getRange(taskRow, 6).setValue(formattedDate);
        let remarkText = timestamp + " - Initial date set";
        if (reason && reason.trim() !== '') remarkText += ": " + reason;
        if (imageUrl) remarkText = "Image attached. " + remarkText;
        const currentRemark = masterSheet.getRange(taskRow, 12).getValue();
        masterSheet.getRange(taskRow, 12).setValue(currentRemark ? (currentRemark + "\n" + remarkText) : remarkText);
        return { status: "success", message: "Task date set for the first time" + (imageUrl ? " with image" : "") };

      } else if (isShifted) {
        masterSheet.getRange(taskRow, 11).setValue("Shifted");
        const allData = masterSheet.getDataRange().getValues();
        let newRowIndex = -1;
        for (let i = 0; i < allData.length; i++) if (!allData[i][1] || allData[i][1] === "") { newRowIndex = i + 1; break; }
        if (newRowIndex === -1) newRowIndex = allData.length + 1;

        const newTaskId = 'Task/' + new Date().getTime().toString().slice(-6);
        const username = masterSheet.getRange(taskRow, 3).getValue();
        const doerName = masterSheet.getRange(taskRow, 4).getValue();
        const taskDescription = masterSheet.getRange(taskRow, 5).getValue();
        const voiceNoteLink = masterSheet.getRange(taskRow, 13).getValue();
        const attachmentLink = masterSheet.getRange(taskRow, 14).getValue();
        const evidenceRequired = masterSheet.getRange(taskRow, 17).getValue();
        const colR = masterSheet.getRange(taskRow, 18).getValue();
        const colS = masterSheet.getRange(taskRow, 19).getValue();
        const colT = masterSheet.getRange(taskRow, 20).getValue();

        masterSheet.getRange(newRowIndex, 1).setValue(timestamp);
        masterSheet.getRange(newRowIndex, 2).setValue(newTaskId);
        masterSheet.getRange(newRowIndex, 3).setValue(username);
        masterSheet.getRange(newRowIndex, 4).setValue(doerName);
        masterSheet.getRange(newRowIndex, 5).setValue(taskDescription);
        masterSheet.getRange(newRowIndex, 6).setValue(formattedDate);
        masterSheet.getRange(newRowIndex, 11).setValue("Pending");
        if (voiceNoteLink) masterSheet.getRange(newRowIndex, 13).setValue(voiceNoteLink);
        if (attachmentLink) masterSheet.getRange(newRowIndex, 14).setValue(attachmentLink);
        if (evidenceRequired) masterSheet.getRange(newRowIndex, 17).setValue(evidenceRequired);
        masterSheet.getRange(newRowIndex, 18).setValue(colR);
        masterSheet.getRange(newRowIndex, 19).setValue(colS);
        masterSheet.getRange(newRowIndex, 20).setValue(colT);

        const originalTaskId = masterSheet.getRange(taskRow, 2).getValue();
        const remarkPrefix = imageUrl ? "Image attached. " : "";
        masterSheet.getRange(newRowIndex, 12).setValue(remarkPrefix + timestamp + " - Shifted from Task ID: " + originalTaskId + " - " + reason);
        if (imageUrl) masterSheet.getRange(newRowIndex, 15).setValue(imageUrl);

        return { status: "success", message: "Task shifted to a new week and new task created" + (imageUrl ? " with image" : "") };

      } else {
        const currentRevision1 = masterSheet.getRange(taskRow, 7).getValue();
        if (!currentRevision1 || currentRevision1 === "") masterSheet.getRange(taskRow, 7).setValue(formattedDate);
        else masterSheet.getRange(taskRow, 8).setValue(formattedDate);

        let remarkText = timestamp + " - " + reason;
        if (imageUrl) remarkText = "Image attached. " + remarkText;
        const currentRemark = masterSheet.getRange(taskRow, 12).getValue();
        masterSheet.getRange(taskRow, 12).setValue(currentRemark ? (currentRemark + "\n" + remarkText) : remarkText);
        return { status: "success", message: "Task date updated (same week)" + (imageUrl ? " with image" : "") };
      }
    }
    return { status: "error", message: "Unknown action: " + action };
  } catch (error) {
    console.error("Error in updateTaskDateWithImage:", error);
    return { status: "error", message: error.toString() };
  }
}

function updateTaskDate(taskId, nextDate, reason, action, isShifted) {
  return updateTaskDateWithImage(taskId, nextDate, reason, action, isShifted, null);
}

function reassignTask(taskId, newDoerName, adminName) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot reassign tasks.' };
  try {
    const sheet = sheet_(CONFIG.TABS.MASTER);
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 0; i < data.length; i++) if (data[i][1] === taskId) { rowIndex = i + 1; break; }
    if (rowIndex === -1) throw new Error("Task not found");

    const oldDoer = sheet.getRange(rowIndex, 4).getValue();
    const taskDescription = sheet.getRange(rowIndex, 5).getValue();
    const dueDate = sheet.getRange(rowIndex, 6).getValue();
    const priority = sheet.getRange(rowIndex, 21).getValue();
    const now = new Date();
    const formattedDate = Utilities.formatDate(now, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");

    sheet.getRange(rowIndex, 4).setValue(newDoerName);
    const historyText = 'Reassigned: ' + oldDoer + ' -> ' + newDoerName + ' by ' + adminName + ' on ' + formattedDate;
    const currentRemark = sheet.getRange(rowIndex, 12).getValue();
    sheet.getRange(rowIndex, 12).setValue(currentRemark ? currentRemark + "\n" + historyText : historyText);

    sendTaskNotificationEmail(newDoerName, taskId, "REASSIGNED: " + taskDescription, dueDate, "", [], adminName, priority);
    return { success: true, message: "Task reassigned and new doer notified" };
  } catch (e) { return { success: false, message: e.toString() }; }
}

function approveTask(taskId) {
  try {
    const userSession = getUserSession();
    if (!userSession) return { success: false, message: 'Not authenticated' };
    const accessLevel = userSession.accessLevel || getUserAccessLevel(userSession.role);
    if (accessLevel !== 'ADMIN_FULL') return { success: false, message: 'Only Admin (Full Access) can approve tasks' };

    const sheet = sheet_(CONFIG.TABS.MASTER);
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) if (String(data[i][1]).trim() === String(taskId).trim()) { rowIndex = i + 1; break; }
    if (rowIndex === -1) return { success: false, message: 'Task not found: ' + taskId };

    const currentStatus = String(data[rowIndex - 1][10]).trim();
    if (currentStatus.toLowerCase() !== 'approval waiting') {
      return { success: false, message: 'Task status is "' + currentStatus + '". Only "Approval Waiting" tasks can be approved.' };
    }

    sheet.getRange(rowIndex, 11).setValue('Completed');
    const now = new Date();
    const timestamp = [String(now.getDate()).padStart(2,'0'), String(now.getMonth()+1).padStart(2,'0'), now.getFullYear()].join('/') +
      ' ' + [String(now.getHours()).padStart(2,'0'), String(now.getMinutes()).padStart(2,'0')].join(':');
    const approvalRemark = timestamp + ' - Task Approved by ' + userSession.name;
    const remarkCell = sheet.getRange(rowIndex, 18);
    const currentRemark = remarkCell.getValue();
    remarkCell.setValue(currentRemark ? currentRemark + '\n' + approvalRemark : approvalRemark);

    try {
      sendTaskApprovedEmail(taskId, data[rowIndex-1][3], data[rowIndex-1][4], data[rowIndex-1][2], userSession.name, data[rowIndex-1][20]);
    } catch (emailErr) { Logger.log('Approval email failed: ' + emailErr.toString()); }

    SpreadsheetApp.flush();
    return { success: true, message: 'Task approved successfully' };
  } catch (error) { Logger.log('approveTask error: ' + error.toString()); return { success: false, message: error.toString() }; }
}

function disapproveTask(taskId, reason) {
  try {
    const userSession = getUserSession();
    if (!userSession) return { success: false, message: 'Not authenticated' };
    const accessLevel = userSession.accessLevel || getUserAccessLevel(userSession.role);
    if (accessLevel !== 'ADMIN_FULL') return { success: false, message: 'Only Admin (Full Access) can disapprove tasks' };
    if (!reason || !reason.trim()) return { success: false, message: 'Reason is required for disapproval' };

    const sheet = sheet_(CONFIG.TABS.MASTER);
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) if (String(data[i][1]).trim() === String(taskId).trim()) { rowIndex = i + 1; break; }
    if (rowIndex === -1) return { success: false, message: 'Task not found: ' + taskId };

    const currentStatus = String(data[rowIndex - 1][10]).trim();
    if (currentStatus.toLowerCase() !== 'approval waiting') {
      return { success: false, message: 'Task status is "' + currentStatus + '". Only "Approval Waiting" tasks can be disapproved.' };
    }

    sheet.getRange(rowIndex, 11).setValue('Pending');
    const now = new Date();
    const timestamp = [String(now.getDate()).padStart(2,'0'), String(now.getMonth()+1).padStart(2,'0'), now.getFullYear()].join('/') +
      ' ' + [String(now.getHours()).padStart(2,'0'), String(now.getMinutes()).padStart(2,'0')].join(':');
    const disapprovalRemark = timestamp + ' - Task Disapproved by ' + userSession.name + '. Reason: ' + reason.trim();
    const remarkCell = sheet.getRange(rowIndex, 18);
    const currentRemark = remarkCell.getValue();
    remarkCell.setValue(currentRemark ? currentRemark + '\n' + disapprovalRemark : disapprovalRemark);

    const reasonCell = sheet.getRange(rowIndex, 12);
    const currentReason = reasonCell.getValue();
    reasonCell.setValue(currentReason ? currentReason + '\n' + timestamp + ' - Disapproved: ' + reason.trim() : timestamp + ' - Disapproved: ' + reason.trim());

    try {
      sendTaskDisapprovedEmail(taskId, data[rowIndex-1][3], data[rowIndex-1][4], data[rowIndex-1][2], userSession.name, data[rowIndex-1][20], reason.trim());
    } catch (emailErr) { Logger.log('Disapproval email failed: ' + emailErr.toString()); }

    SpreadsheetApp.flush();
    return { success: true, message: 'Task disapproved successfully' };
  } catch (error) { Logger.log('disapproveTask error: ' + error.toString()); return { success: false, message: error.toString() }; }
}

function deleteDelegatedTask(taskId) {
  const session = getUserSession();
  if (!canEdit_(session)) throw new Error('View-only access: you cannot delete tasks.');
  try {
    const sheet = sheet_(CONFIG.TABS.MASTER);
    const data = sheet.getRange("B:B").getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) if (data[i][0] === taskId) { rowIndex = i + 1; break; }
    if (rowIndex === -1) throw new Error("Task ID not found: " + taskId);
    sheet.deleteRow(rowIndex);
    return { success: true };
  } catch (error) { Logger.log('Error deleting delegated task: ' + error.toString()); throw new Error(error.toString()); }
}


// ═══════════════════════════════════════════════════════════════════════════
// SCORECARD — now combines Delegation (Master) + Checklist, incl. non-functional
// ═══════════════════════════════════════════════════════════════════════════
// Row shape kept identical to the original ScoreCard page's expectations, so its
// existing filter/TAT/status logic needs zero changes:
//   [0] AssignedTo (Name)   [1] Task description   [2] Planned date   [3] Actual date
//   [4] Task ID             [5] Task Type/Source    [6] (unused)       [7] Assigned By
//   [8] NonFunctional flag (1/0) — NEW, appended at the end, purely additive.
function getScoreCardData() {
  try {
    const userSession = getUserSession();
    if (!userSession) return [];
    const accessLevel = userSession.accessLevel || getUserAccessLevel(userSession.role);
    const userName = userSession.name.trim().toLowerCase();
    const combined = [];

    // --- Delegation (Master) rows -> normalized ---
    try {
      const master = sheet_(CONFIG.TABS.MASTER).getDataRange().getValues().slice(1);
      master.forEach(function(row) {
        if (!row[3]) return; // no assignee
        const status = (row[10] || '').toString();
        combined.push([
          row[3],                          // [0] Assigned To
          row[4],                          // [1] Task description
          row[8] || row[5] || '',          // [2] Planned/Due date
          status.toLowerCase() === 'completed' ? (row[21] || '') : '', // [3] Actual completion date
          row[1],                          // [4] Task ID
          'Delegation',                    // [5] Task Type / Source
          '',                              // [6] unused
          row[2],                          // [7] Assigned By
          status.toLowerCase() === 'non-functional' ? 1 : 0  // [8] Non-functional flag
        ]);
      });
    } catch (e) { Logger.log('Scorecard checklist merge skipped: ' + e); }

    // --- Checklist rows (all sub-sheets) -> normalized ---
    try {
      const sheetsToSearch = ["Checklist", "Ho checklist", "Bhandup checklist"];
      const ss = ss_();
      sheetsToSearch.forEach(function(name) {
        const sh = ss.getSheetByName(name);
        if (!sh || sh.getLastRow() < 2) return;
        const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 13).getValues();
        rows.forEach(function(row) {
          if (!row[1]) return; // no name
          const isNonFunctional = (row[8] || '').toString().toLowerCase() === 'non-functional';
          combined.push([
            row[1],            // [0] Name
            row[4],            // [1] Task description
            row[5],            // [2] Planned
            row[6],            // [3] Actual
            row[2],            // [4] Task ID
            'Checklist',       // [5] Task Type / Source
            '',                // [6] unused
            '',                // [7] Assigned By (checklist has none)
            isNonFunctional ? 1 : 0  // [8] Non-functional flag
          ]);
        });
      });
    } catch (e) { Logger.log('Scorecard checklist merge skipped: ' + e); }

    const filtered = combined.filter(function(row) {
      if (!row || row.length === 0 || row[0] === '') return false;
      if (accessLevel === 'ADMIN_FULL' || accessLevel === 'ADMIN_VIEW') return true;
      const assignedTo = row[0] ? row[0].toString().trim().toLowerCase() : '';
      const assignedBy = row[7] ? row[7].toString().trim().toLowerCase() : '';
      if (accessLevel === 'TL') return assignedTo === userName || assignedBy === userName;
      return assignedTo === userName;
    });

    return filtered.map(function(row) {
      const r = row.slice();
      [2, 3].forEach(function(idx) {
        if (r[idx] instanceof Date && !isNaN(r[idx])) {
          const d = r[idx];
          r[idx] = [String(d.getDate()).padStart(2,'0'), String(d.getMonth()+1).padStart(2,'0'), d.getFullYear()].join('/') +
                   ' ' + [String(d.getHours()).padStart(2,'0'), String(d.getMinutes()).padStart(2,'0'), String(d.getSeconds()).padStart(2,'0')].join(':');
        }
      });
      return r;
    });
  } catch (error) { console.error('Error in getScoreCardData:', error); return []; }
}


// ═══════════════════════════════════════════════════════════════════════════
// CHECKLIST
// ═══════════════════════════════════════════════════════════════════════════
// Score Card > View Tasks: every task assigned to one doer, without dates.
// A repeating checklist task has many rows in the sheet, so it is returned once with its first Task ID.
function getDoerAssignedTasks(doerName) {
  const session = requireLogin_(), level = getUserAccessLevel(session.role);
  const me = session.name.trim().toLowerCase(), doer = String(doerName || '').trim().toLowerCase();
  if (level === 'DOER' && doer !== me) throw new Error('You can see only your own tasks.');

  const seen = {}, checklist = [];
  sheet_(CONFIG.TABS.CHECKLIST).getDataRange().getValues().slice(1).forEach(function(r) {
    if (!r[2] || String(r[1]).trim().toLowerCase() !== doer) return;
    const key = String(r[4]).trim().toLowerCase() + '|' + r[3];
    if (seen[key]) return;
    seen[key] = true;
    checklist.push({ id: String(r[2]), task: String(r[4]), freq: String(r[3]) });
  });

  const delegation = [];
  sheet_(CONFIG.TABS.MASTER).getDataRange().getValues().slice(1).forEach(function(r) {
    if (!r[1] || String(r[3]).trim().toLowerCase() !== doer) return;
    if (String(r[10]).trim().toLowerCase() === 'shifted') return;            // the same task is there again with its new ID
    if (level === 'TL' && doer !== me && String(r[2]).trim().toLowerCase() !== me) return;
    delegation.push({ id: String(r[1]), task: String(r[4]) });
  });
  return { checklist: checklist, delegation: delegation };
}

function getChecklistData() {
  try {
    const userSession = getUserSession();
    if (!userSession) return [];
    const accessLevel = userSession.accessLevel || getUserAccessLevel(userSession.role);
    const userName = userSession.name.trim().toLowerCase();
    const ss = ss_();
    const sheetsToSearch = ["Checklist", "Ho checklist", "Bhandup checklist"];
    let allData = [];
    sheetsToSearch.forEach(function(sheetName) {
      const sheet = ss.getSheetByName(sheetName);
      if (sheet && sheet.getLastRow() >= 2) {
        const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 15).getDisplayValues();
        
        // --- NAYA CODE: Yahan blank rows filter ho jayengi jisme Task ID (Column C / Index 2) khali hai ---
        const validData = data.filter(function(row) {
          return row[2] && row[2].toString().trim() !== '';
        });
        
        allData = allData.concat(validData);
      }
    });
    if (accessLevel === 'ADMIN_FULL' || accessLevel === 'ADMIN_VIEW' || accessLevel === 'TL') return allData;
    return allData.filter(function(row) { return row[1].toString().trim().toLowerCase() === userName; });
  } catch (e) { Logger.log("Error in getChecklistData: " + e.toString()); return []; }
}

function addNewTask(name, email, task, freq, date, proofRequired) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot add tasks.' };
  try {
    const ss = ss_();
    let sheet = ss.getSheetByName("Checklist");
    if (!sheet) {
      sheet = ss.insertSheet("Checklist");
      sheet.appendRow(["Email", "Name", "Task ID", "Freq", "Task", "Planned", "Actual", "Proof is Required", "Document", "MD Remark", "EA Remark", "Follow Up Count", "History"]);
    }

    const holidaySheet = ss.getSheetByName('Holiday List');
    const holidayDates = [];
    if (holidaySheet) {
      const values = holidaySheet.getRange("A2:A" + holidaySheet.getLastRow()).getValues();
      for (let i = 0; i < values.length; i++) if (values[i][0] instanceof Date) holidayDates.push(values[i][0].toDateString());
    }

    const startDate = new Date(date);
    const HORIZON_YEARS = { 'Half Yearly': 3, 'Yearly': 5 };
    const years = HORIZON_YEARS[freq];
    const endDate = years
      ? new Date(startDate.getFullYear() + years, 11, 31)
      : new Date(new Date().getFullYear(), 11, 31);
    const rowsToAdd = [];
    let currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      if (freq === "Daily" && currentDate.getDay() === 0) { currentDate.setDate(currentDate.getDate() + 1); continue; }
      if (holidayDates.includes(currentDate.toDateString())) { currentDate.setDate(currentDate.getDate() + 1); continue; }

      const taskId = "TSK/" + getNextChecklistTaskNumber_();
      const formattedPlannedDate = Utilities.formatDate(currentDate, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
      rowsToAdd.push([email, name, taskId, freq, task, formattedPlannedDate, "", proofRequired, "", "", "", 0, ""]);

    const originalDay = startDate.getDate();
      
      if (freq === "Daily") {
        currentDate.setDate(currentDate.getDate() + 1);
      } else if (freq === "Weekly") {
        currentDate.setDate(currentDate.getDate() + 7);
      } else {
        let addMonths = 0;
        if (freq === "Monthly") addMonths = 1;
        else if (freq === "Quarterly") addMonths = 3;
        else if (freq === "Half Yearly") addMonths = 6;
        else if (freq === "Yearly") addMonths = 12;
        else break;

        // Date ko 1 set karte hain taaki "31 Feb" jaisa overflow error na aaye
        let targetMonth = currentDate.getMonth() + addMonths;
        currentDate.setDate(1);
        currentDate.setMonth(targetMonth);
        
        // Naye mahine me total din kitne hain (ex: Feb me 28 ya 29)
        let daysInNewMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
        
        // Original day aur naye mahine ke aakhri din me se jo chota ho, wo set karein
        currentDate.setDate(Math.min(originalDay, daysInNewMonth));
      }
    }

    if (rowsToAdd.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, rowsToAdd[0].length).setValues(rowsToAdd);
      try { sendChecklistAssignmentEmail(name, email, task, freq, date); } catch (e) {}
    }
    return { success: true, message: rowsToAdd.length + " tasks generated successfully." };
  } catch (error) { return { success: false, message: error.toString() }; }
}

// Scans Column C ("Task ID") across all three checklist sheets for the highest
// existing "TSK/<number>" and returns the next number to use. Falls back to 1
// if none exist yet. Scanning all three sheets (not just "Checklist") keeps
// IDs globally unique even though tasks are split across sub-sheets.
function getNextChecklistTaskNumber_(primarySheet) {
  const ss = ss_();
  const sheetsToScan = ["Checklist", "Ho checklist", "Bhandup checklist"];
  let maxNum = 0;
  sheetsToScan.forEach(function(name) {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    const ids = sh.getRange(2, 3, sh.getLastRow() - 1, 1).getValues(); // column C
    ids.forEach(function(row) {
      const val = String(row[0] || '');
      const m = val.match(/TSK\/(\d+)/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    });
  });
  return maxNum + 1;
}

function getDoerEmail(doerName) {
  const sheet = sheet_(CONFIG.TABS.DOERS);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) if (data[i][DL_COL.NAME] === doerName) return data[i][DL_COL.EMAIL];
  return "";
}

// SERVER (Code.gs) — return the real error instead of swallowing it
function updateTaskCompletion(taskId, fileUrl) {
  try {
    const found = getChecklistSheetAndRow(taskId);
    if (!found) return { success: false, message: 'Task not found: ' + taskId };
    const sheet = found.sheet, rowIndex = found.rowIndex;
    const formattedDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
    sheet.getRange(rowIndex, 7).setValue(formattedDate);
    if (fileUrl) sheet.getRange(rowIndex, 9).setValue(fileUrl);
    SpreadsheetApp.flush();   // ← force the write to commit before we tell the client "done"

    try {
      const doerEmail = found.data[rowIndex - 1][0];
      const doerName = found.data[rowIndex - 1][1];
      const taskDesc = found.data[rowIndex - 1][4];
      if (doerEmail) sendChecklistCompletedEmail(doerEmail, doerName, taskId, taskDesc, "Global",
        found.data[rowIndex - 1][3], found.data[rowIndex - 1][5]);
    } catch (emailErr) { Logger.log('Completion email failed: ' + emailErr); }
    return { success: true };
  } catch (error) {
    Logger.log('updateTaskCompletion error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}


// One-time only: run this manually from the Apps Script editor once, then
// never again. Resets the counter to 0 so the next generated ID is TSK/1.
function resetTaskIdCounter_ONE_TIME() {
  PropertiesService.getScriptProperties().setProperty('CL_TASK_ID_COUNTER', '0');
}

function getNextChecklistTaskNumber_() {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let current = parseInt(props.getProperty('CL_TASK_ID_COUNTER') || '0', 10);
    current++;
    props.setProperty('CL_TASK_ID_COUNTER', String(current));
    return current;
  } finally {
    lock.releaseLock();
  }
}

function uploadTaskProof(fileData, taskId, folderId) {
  try {
    if (!fileData || !fileData.contents) throw new Error("No file data received.");
    const folder = DriveApp.getFolderById(folderId || CONFIG.UPLOAD_FOLDER_ID);
    const fileName = taskId + '_proof_' + new Date().getTime() + '_' + fileData.name;
    let clean = fileData.contents;
    if (typeof clean === 'string' && clean.indexOf(",") > -1) clean = clean.split(",")[1];
    const bytes = Utilities.base64Decode(clean);
    const blob = Utilities.newBlob(bytes, fileData.type || 'application/octet-stream', fileName);
    const file = folder.createFile(blob);
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    return file.getUrl();
  } catch (error) { console.error('Error uploading proof document: ', error); throw new Error("Failed to upload document: " + (error.message || error.toString())); }
}

function getDoerList() {
  try { 
    const sheet = sheet_(CONFIG.TABS.DOERS);
    const emails = sheet.getRange('A2:A' + sheet.getLastRow()).getValues();
    const names = sheet.getRange('B2:B' + sheet.getLastRow()).getValues();
    const doerList = [];
    for (let i = 0; i < emails.length; i++) {
      if (emails[i][0] === '' || names[i][0] === '' || isDoerHeaderRow_(emails[i][0], names[i][0])) continue;
      doerList.push({ email: emails[i][0], name: names[i][0] });
    }
    return doerList;
  } catch (error) { Logger.log('Error getting doer list: ' + error); return []; }
}

function addMDRemarkChecklist(taskId, remark) {
  const session = getUserSession();
  if (!canEdit_(session)) throw new Error('View-only access: you cannot add remarks.');
  try {
    const found = getChecklistSheetAndRow(taskId);
    if (!found) throw new Error('Task not found: ' + taskId);
    const currentRemarks = found.data[found.rowIndex - 1][9] || '';
    found.sheet.getRange(found.rowIndex, 10).setValue(currentRemarks.trim() ? currentRemarks + '\n' + remark : remark);
    return true;
  } catch (error) { throw new Error('Failed to add MD remark: ' + error.message); }
}

function addEARemarkChecklist(taskId, remark) {
  const session = getUserSession();
  if (!canEdit_(session)) throw new Error('View-only access: you cannot add remarks.');
  try {
    const found = getChecklistSheetAndRow(taskId);
    if (!found) throw new Error('Task not found: ' + taskId);
    const currentRemarks = found.data[found.rowIndex - 1][10] || '';
    found.sheet.getRange(found.rowIndex, 11).setValue(currentRemarks.trim() ? currentRemarks + '\n' + remark : remark);
    let followUpCount = found.data[found.rowIndex - 1][11] || 0;
    followUpCount = isNaN(followUpCount) ? 0 : parseInt(followUpCount) + 1;
    found.sheet.getRange(found.rowIndex, 12).setValue(followUpCount);
    return true;
  } catch (error) { throw new Error('Failed to add EA remark: ' + error.message); }
}

function addBulkMDRemarks(taskIds, remark) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot add remarks.' };
  try {
    const sheet = sheet_(CONFIG.TABS.CHECKLIST);
    const data = sheet.getDataRange().getValues();
    const results = { success: true, processed: 0, failed: 0, errors: [] };
    taskIds.forEach(function(taskId) {
      try {
        let rowIndex = -1;
        for (let i = 0; i < data.length; i++) if (String(data[i][2]).trim() === String(taskId).trim()) { rowIndex = i + 1; break; }
        if (rowIndex === -1) { results.failed++; results.errors.push('Task ID not found: ' + taskId); return; }
        const currentRemarks = data[rowIndex - 1][9] || '';
        sheet.getRange(rowIndex, 10).setValue(currentRemarks.trim() ? currentRemarks + '\n' + remark : remark);
        results.processed++;
      } catch (error) { results.failed++; results.errors.push('Error updating task ' + taskId + ': ' + error.message); }
    });
    if (results.failed > 0) results.success = false;
    return results;
  } catch (error) { Logger.log('Error adding bulk MD remark: ' + error.message); return { success: false, message: 'Failed: ' + error.message }; }
}

function addBulkEARemarks(taskIds, remark) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot add remarks.' };
  try {
    const sheet = sheet_(CONFIG.TABS.CHECKLIST);
    const data = sheet.getDataRange().getValues();
    const results = { success: true, processed: 0, failed: 0, errors: [] };
    taskIds.forEach(function(taskId) {
      try {
        let rowIndex = -1;
        for (let i = 0; i < data.length; i++) if (String(data[i][2]).trim() === String(taskId).trim()) { rowIndex = i + 1; break; }
        if (rowIndex === -1) { results.failed++; results.errors.push('Task ID not found: ' + taskId); return; }
        const currentRemarks = data[rowIndex - 1][10] || '';
        sheet.getRange(rowIndex, 11).setValue(currentRemarks.trim() ? currentRemarks + '\n' + remark : remark);
        let followUpCount = data[rowIndex - 1][11] || 0;
        if (isNaN(followUpCount)) followUpCount = 0;
        sheet.getRange(rowIndex, 12).setValue(parseInt(followUpCount) + 1);
        results.processed++;
      } catch (error) { results.failed++; results.errors.push('Error updating task ' + taskId + ': ' + error.message); }
    });
    if (results.failed > 0) results.success = false;
    return results;
  } catch (error) { Logger.log('Error adding bulk EA remark: ' + error.message); return { success: false, message: 'Failed: ' + error.message }; }
}

// Marks a checklist task Non-Functional — tracked distinctly for ScoreCard reporting.
function markTaskAsNonFunctional(taskId) {
  const session = getUserSession();
  if (!canEdit_(session)) return false;
  try {
    const found = getChecklistSheetAndRow(taskId);
    if (!found) throw new Error('Task not found: ' + taskId);
    const formattedDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
    found.sheet.getRange(found.rowIndex, 7).setValue(formattedDate);
    found.sheet.getRange(found.rowIndex, 9).setValue("Non-Functional");
    return true;
  } catch (error) { Logger.log('Error marking task as non-functional: ' + error); return false; }
}

function deleteTaskByDoerAndTaskName(doerName, taskName) {
  const userSession = getUserSession();
  if (!canEdit_(userSession)) throw new Error('View-only access: you cannot delete tasks.');
  try {
    const ss = ss_();
    const sheetsToSearch = ["Checklist", "Ho checklist", "Bhandup checklist"];
    let deleted = false;
    sheetsToSearch.forEach(function(sheetName) {
      const sheet = ss.getSheetByName(sheetName);
      if (!sheet) return;
      const data = sheet.getDataRange().getValues();
      const matchingRows = [];
      for (let i = 1; i < data.length; i++) {
        if (data[i][1] === doerName && data[i][4] === taskName) matchingRows.push(i);
      }
      matchingRows.sort(function(a, b) { return b - a; });
      matchingRows.forEach(function(rowIndex) { sheet.deleteRow(rowIndex + 1); deleted = true; });
    });
    if (!deleted) throw new Error('No tasks found for doer "' + doerName + '" with task "' + taskName + '"');
    return true;
  } catch (error) { throw error; }
}

function updateTaskByDoerAndTaskName(doerName, taskName, newDoerName, newTaskDesc) {
  const userSession = getUserSession();
  if (!canEdit_(userSession)) throw new Error('View-only access: you cannot update tasks.');
  try {
    const ss = ss_();
    const doerListData = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    let doerEmail = "";
    for (let i = 1; i < doerListData.length; i++) if (doerListData[i][DL_COL.NAME] === newDoerName) { doerEmail = doerListData[i][DL_COL.EMAIL]; break; }

    const sheetsToSearch = ["Checklist", "Ho checklist", "Bhandup checklist"];
    sheetsToSearch.forEach(function(sheetName) {
      const sheet = ss.getSheetByName(sheetName);
      if (!sheet) return;
      const data = sheet.getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        if (data[i][1] === doerName && data[i][4] === taskName) {
          sheet.getRange(i + 1, 2).setValue(newDoerName);
          sheet.getRange(i + 1, 1).setValue(doerEmail);
          sheet.getRange(i + 1, 5).setValue(newTaskDesc);
          const formattedDate = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
          const historyText = 'Reassigned: ' + doerName + ' -> ' + newDoerName + ' on ' + formattedDate;
          const mdRemarkCell = sheet.getRange(i + 1, 10);
          const currentMDRemark = mdRemarkCell.getValue();
          mdRemarkCell.setValue(currentMDRemark ? currentMDRemark + '\n' + historyText : historyText);
        }
      }
    });
    return true;
  } catch (error) { throw error; }
}

function reassignChecklistTaskLog(taskId, newDoer, adminName) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot reassign tasks.' };
  try {
    const found = getChecklistSheetAndRow(taskId);
    if (!found) throw new Error('Task not found: ' + taskId);
    const sheet = found.sheet, rowIndex = found.rowIndex, data = found.data;

    const oldDoer = data[rowIndex - 1][1];
    const freq = data[rowIndex - 1][3];
    const taskDesc = data[rowIndex - 1][4];
    const plannedDate = data[rowIndex - 1][5];

    sheet.getRange(rowIndex, 2).setValue(newDoer);
    const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
    const logMessage = 'Reassigned: ' + oldDoer + ' -> ' + newDoer + ' by ' + adminName + ' on ' + timestamp;
    const existingLogs = data[rowIndex - 1][12] || "";
    sheet.getRange(rowIndex, 13).setValue(existingLogs ? existingLogs + "\n" + logMessage : logMessage);

    const doerData = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    let newDoerEmail = '';
    for (let j = 1; j < doerData.length; j++) if (doerData[j][DL_COL.NAME] === newDoer) { newDoerEmail = doerData[j][DL_COL.EMAIL]; break; }
    if (newDoerEmail) {
      sheet.getRange(rowIndex, 1).setValue(newDoerEmail);
      try { sendChecklistReassignmentEmail(taskId, newDoer, oldDoer, adminName, taskDesc, plannedDate, freq, newDoerEmail); } catch (e) {}
    }
    return { success: true, message: "Task reassigned successfully!" };
  } catch (error) { return { success: false, message: error.toString() }; }
}

function sendChecklistReassignmentEmail(taskId, newDoer, oldDoer, adminName, taskDesc, plannedDate, freq, doerEmail) {
  try {
    const html = vibEmailHtml_({
      system: 'Checklist', accent: '#C2410C', badgeBg: '#FFEDD5', badge: 'Reassigned to you',
      title: 'Checklist task reassigned to you',
      name: newDoer,
      intro: 'a checklist task has been moved to you by ' + adminName + '.',
      rows: [
        ['Task ID', taskId],
        ['Task', taskDesc],
        ['Frequency', freq || ''],
        ['Planned', vibFmtDate_(plannedDate) || 'Not set'],
        ['Previously with', oldDoer]
      ],
      link: CONFIG.HUB_URL, button: 'Open Checklist'
    });
    GmailApp.sendEmail(doerEmail, 'Checklist task reassigned to you: ' + taskId, 'Checklist task ' + taskId + ' has been reassigned to you.', { htmlBody: html, name: 'Vibgyor Checklist' });
    return true;
  } catch (error) { Logger.log('Failed to send checklist reassignment email: ' + error.toString()); return false; }
}

function sendChecklistAssignmentEmail(name, email, task, freq, startDate) {
  try {
    const html = vibEmailHtml_({
      system: 'Checklist', accent: '#4B3FC8', badgeBg: '#EDE9FE', badge: 'New task',
      title: 'New checklist task assigned',
      name: name,
      intro: 'a new recurring checklist task has been assigned to you.',
      rows: [
        ['Task', task],
        ['Frequency', freq],
        ['Starts from', vibFmtDate_(startDate)]
      ],
      link: CONFIG.HUB_URL, button: 'Open Checklist'
    });
    GmailApp.sendEmail(email, 'New checklist task: ' + task, 'A new checklist task has been assigned to you: ' + task, { htmlBody: html, name: 'Vibgyor Checklist' });
  } catch (e) { Logger.log('Failed to send email: ' + e.toString()); }
}

function sendChecklistCompletedEmail(doerEmail, doerName, taskId, taskDesc, location, freq, planned) {
  try {
    const html = vibEmailHtml_({
      system: 'Checklist', accent: '#0E8A4C', badgeBg: '#E3F4EA', badge: '✓ Completed',
      title: 'Checklist task completed',
      name: doerName,
      intro: 'your checklist task has been marked as done.',
      rows: [
        ['Task ID', taskId],
        ['Task', taskDesc],
        ['Frequency', freq || ''],
        ['Planned', vibFmtDate_(planned)],
        ['Completed on', vibFmtDate_(new Date())]
      ],
      link: CONFIG.HUB_URL, button: 'Open Checklist'
    });
    GmailApp.sendEmail(doerEmail, 'Checklist task completed: ' + taskId, 'Checklist task ' + taskId + ' has been marked as done.', { htmlBody: html, name: 'Vibgyor Checklist' });
  } catch (error) { Logger.log('Error sending completion email: ' + error.toString()); }
}

/* ===== Shared Vibgyor email layout ===== */
function vibEsc_(v) {
  return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}

function vibFmtDate_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
  const s = String(v || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);   // 2026-10-09T10:00 → 09/10/2026 10:00
  if (m) return m[3] + '/' + m[2] + '/' + m[1] + (m[4] ? ' ' + m[4] + ':' + m[5] : '');
  return s;
}

function vibEmailHtml_(o) {
  const accent = o.accent || '#4B3FC8';
  const rows = (o.rows || []).filter(function (r) { return r[1] !== '' && r[1] != null; });
  const rowsHtml = rows.map(function (r, i) {
    const line = i ? 'border-top:1px solid #E3ECF4;' : '';
    return '<tr>' +
      '<td style="padding:12px 18px;' + line + 'font-size:12px;color:#7A90A8;width:36%;vertical-align:top;">' + vibEsc_(r[0]) + '</td>' +
      '<td style="padding:12px 18px;' + line + 'font-size:14px;color:#0B2A4A;font-weight:600;line-height:1.5;">' + vibEsc_(r[1]).replace(/\n/g, '<br>') + '</td>' +
      '</tr>';
  }).join('');

  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#F2F7FB;font-family:Arial,Helvetica,sans-serif;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F7FB;padding:28px 12px;"><tr><td align="center">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #E3ECF4;border-radius:14px;overflow:hidden;">' +

    '<tr><td bgcolor="#0B4F6E" style="background:#0B4F6E;background-image:linear-gradient(90deg,#0A3553,#0B4F6E 55%,#0E6A86);padding:22px 28px;">' +
      '<table role="presentation" cellpadding="0" cellspacing="0"><tr>' +
        '<td style="background:#ffffff;border-radius:10px;padding:4px;width:40px;height:40px;" align="center">' +
          '<img src="' + CONFIG.LOGO_URL + '" width="36" height="36" alt="Vibgyor" style="display:block;width:36px;height:36px;object-fit:contain;"></td>' +
        '<td style="padding-left:12px;"><div style="font-size:17px;font-weight:700;color:#ffffff;">Vibgyor</div>' +
          '<div style="font-size:12px;color:#B8D3E4;">' + vibEsc_(o.system || 'Checklist') + '</div></td>' +
      '</tr></table></td></tr>' +

    '<tr><td style="padding:28px 28px 6px;">' +
      '<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:' + (o.badgeBg || '#EDE9FE') + ';color:' + accent + ';font-size:12px;font-weight:700;">' + vibEsc_(o.badge || '') + '</span>' +
      '<h1 style="margin:14px 0 6px;font-size:22px;line-height:1.3;color:#0B2A4A;">' + vibEsc_(o.title) + '</h1>' +
      '<p style="margin:0;font-size:14px;color:#4A6078;line-height:1.6;">Hi <strong style="color:#0B2A4A;">' + vibEsc_(o.name) + '</strong>, ' + vibEsc_(o.intro) + '</p>' +
    '</td></tr>' +

    '<tr><td style="padding:18px 28px 6px;">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E3ECF4;border-left:4px solid ' + accent + ';border-radius:10px;background:#FAFCFE;">' +
      rowsHtml + '</table></td></tr>' +

    (o.link ? '<tr><td style="padding:22px 28px 8px;">' +
      '<a href="' + o.link + '" style="display:inline-block;padding:12px 22px;background:#4B3FC8;color:#ffffff;text-decoration:none;border-radius:10px;font-size:14px;font-weight:700;">' + vibEsc_(o.button || 'Open in Control Center') + '</a>' +
      '</td></tr>' : '') +

    '<tr><td style="padding:22px 28px 26px;">' +
      '<p style="margin:0;padding-top:16px;border-top:1px solid #EEF3F8;font-size:12px;color:#7A90A8;line-height:1.6;">' +
      'Vibgyor Poly Additives Pvt. Ltd. &middot; This is an automated message from the Control Center, please do not reply.</p>' +
    '</td></tr>' +

    '</table></td></tr></table></body></html>';
}

function getChecklistSheetAndRow(taskId) {
  const ss = ss_();
  const sheetsToSearch = ["Checklist", "Ho checklist", "Bhandup checklist"];
  for (let s = 0; s < sheetsToSearch.length; s++) {
    const sheet = ss.getSheetByName(sheetsToSearch[s]);
    if (!sheet) continue;
    const data = sheet.getDataRange().getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][2]).trim() === String(taskId).trim()) return { sheet: sheet, rowIndex: i + 1, data: data };
    }
  }
  return null;
}

function importChecklistTasksFromMasterSheet(sourceSheetId) {
  const session = getUserSession();
  if (!canEdit_(session)) return 0;
  if (!sourceSheetId) { Logger.log('No source sheet ID provided.'); return 0; }
  const srcSS = SpreadsheetApp.openById(sourceSheetId);
  const destSS = ss_();

  let destSheet = destSS.getSheetByName('Checklist');
  if (!destSheet) {
    destSheet = destSS.insertSheet('Checklist');
    destSheet.appendRow(['Email','Name','Task ID','Freq','Task','Planned','Actual','Proof is Required','Document','MD Remark','EA Remark','Follow Up Count','History','Location','Department']);
  }

  const doerListSheet = destSS.getSheetByName('Doer List');
  if (!doerListSheet) { Logger.log('ERROR: "Doer List" sheet not found.'); return 0; }
  const doerData = doerListSheet.getDataRange().getValues();
  const emailMap = {};
  for (let i = 1; i < doerData.length; i++) emailMap[String(doerData[i][DL_COL.NAME]).trim().toLowerCase()] = doerData[i][DL_COL.EMAIL];

  function getLastTaskNumber() {
    const lastRow = destSheet.getLastRow();
    if (lastRow <= 1) return 0;
    const ids = destSheet.getRange(2, 3, lastRow - 1, 1).getValues();
    let max = 0;
    ids.forEach(function(r) { const m = String(r[0]).match(/Task-(\d+)/); if (m) max = Math.max(max, parseInt(m[1])); });
    return max;
  }

  let taskCounter = getLastTaskNumber();
  const sheetsConfig = [
    { name: 'Bhandup ', location: 'Bhandup', department: 'Bhandup' },
    { name: 'Account',  location: 'HO',      department: 'Account' },
    { name: 'HO DME',   location: 'HO',      department: 'HO DME' }
  ];

  const rowsToAdd = [];
  const startDate = new Date();
  sheetsConfig.forEach(function(cfg) {
    const srcSheet = srcSS.getSheetByName(cfg.name);
    if (!srcSheet) { Logger.log('Source sheet not found: ' + cfg.name); return; }
    const data = srcSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const task = data[i][0], freq = data[i][1], doerName = data[i][2];
      if (!task || !doerName) continue;
      const email = emailMap[String(doerName).trim().toLowerCase()] || '';
      taskCounter++;
      rowsToAdd.push([email, doerName, 'Task-' + taskCounter, freq || 'Daily', task, startDate, '', 'No', '', '', '', '', '', cfg.location, cfg.department]);
    }
  });

  if (rowsToAdd.length > 0) destSheet.getRange(destSheet.getLastRow() + 1, 1, rowsToAdd.length, rowsToAdd[0].length).setValues(rowsToAdd);
  Logger.log('Imported ' + rowsToAdd.length + ' tasks.');
  return rowsToAdd.length;
}


// ═══════════════════════════════════════════════════════════════════════════
// AUTOMATED REMINDERS (trigger-based — unchanged logic, centralized links)
// ═══════════════════════════════════════════════════════════════════════════
function dailyAutomatedTaskReminders() {
  const masterSheet = sheet_(CONFIG.TABS.MASTER);
  const checklistSheet = ss_().getSheetByName(CONFIG.TABS.CHECKLIST);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  const notifications = {};

  if (masterSheet) {
    const masterData = masterSheet.getDataRange().getValues();
    for (let i = 1; i < masterData.length; i++) {
      const row = masterData[i];
      const status = (row[10] || "").toString().toLowerCase();
      if (status === 'pending' || status === 'approval waiting') {
        processTaskLogic(row[5], row[3], row[1], row[4], notifications, today, tomorrow, "Delegation");
      }
    }
  }
  if (checklistSheet) {
    const checkData = checklistSheet.getDataRange().getValues();
    for (let i = 1; i < checkData.length; i++) {
      const row = checkData[i];
      if (!row[6]) processTaskLogic(row[5], row[1], row[2], row[4], notifications, today, tomorrow, "Checklist");
    }
  }
  for (const email in notifications) sendConsolidatedReminderEmail(email, notifications[email]);
}

function processTaskLogic(dueDateStr, doerName, taskId, desc, notifications, today, tomorrow, sheetType) {
  if (!dueDateStr || !doerName) return;
  let dueDate;
  try {
    if (dueDateStr instanceof Date) dueDate = new Date(dueDateStr);
    else { const parts = dueDateStr.toString().split(' ')[0].split('/'); dueDate = new Date(parts[2], parts[1] - 1, parts[0]); }
    dueDate.setHours(0, 0, 0, 0);
  } catch (e) { return; }

  let type = "";
  if (dueDate.getTime() === tomorrow.getTime()) type = "REMINDER: Due Tomorrow";
  else if (dueDate < today) type = "OVERDUE: Action Required";

  if (type !== "") {
    const email = getEmailByName(doerName);
    if (email) {
      if (!notifications[email]) notifications[email] = { name: doerName, tasks: [] };
      notifications[email].tasks.push({ id: taskId, desc: desc, due: dueDateStr, type: type, source: sheetType });
    }
  }
}

function getEmailByName(name) {
  const sheet = sheet_(CONFIG.TABS.DOERS);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) if (data[i][DL_COL.NAME] === name) return data[i][DL_COL.EMAIL];
  return null;
}

function sendConsolidatedReminderEmail(email, data) {
  const appUrl = appUrl_();
  const subject = data.tasks.length + ' Pending Tasks Notification';
  let taskListHtml = "";
  data.tasks.forEach(function(t) {
    const color = t.type.indexOf("OVERDUE") > -1 ? "#EF4444" : "#F59E0B";
    taskListHtml += '<div style="margin-bottom:15px;padding:12px;border:1px solid #E2E8F0;border-left:5px solid ' + color + ';border-radius:4px;background:#F8FAFC;">' +
      '<span style="color:' + color + ';font-weight:bold;font-size:14px;">' + t.type + '</span><br>' +
      '<span style="font-size:12px;color:#64748B;">Source: ' + t.source + '</span>' +
      '<table style="width:100%;margin-top:5px;font-size:13px;"><tr><td style="width:80px;color:#94A3B8;">Task ID:</td><td><b>' + t.id + '</b></td></tr>' +
      '<tr><td style="color:#94A3B8;">Description:</td><td>' + t.desc + '</td></tr><tr><td style="color:#94A3B8;">Due Date:</td><td>' + t.due + '</td></tr></table></div>';
  });
  const htmlBody = '<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #CBD5E1;padding:20px;border-radius:8px;">' +
    '<h2 style="color:#1C2657;border-bottom:2px solid #1C2657;padding-bottom:10px;">Hello ' + data.name + ',</h2>' +
    '<p>This is a daily summary of your tasks that require immediate attention.</p>' + taskListHtml +
    '<div style="margin-top:25px;text-align:center;"><a href="' + appUrl + '" style="background:#1C2657;color:#fff;padding:12px 25px;text-decoration:none;border-radius:6px;font-weight:bold;">Open Dashboard</a></div></div>';
  GmailApp.sendEmail(email, subject, "", { htmlBody: htmlBody });
}


// ═══════════════════════════════════════════════════════════════════════════
// DOER LIST (Setting.html) — Column layout: Email, Name, Role, Mobile, System, HelpLink
// ═══════════════════════════════════════════════════════════════════════════
function getDoerListData() {
  try {
    const userSession = getUserSession();
    if (!userSession) return [];
    const sheet = sheet_(CONFIG.TABS.DOERS);
    const values = sheet.getDataRange().getValues();
    return values.slice(1).filter(function(row) { return row[0] !== ''; }).map(function(row) { return row.slice(); });
  } catch (error) { console.error('Error in getDoerListData:', error); return []; }
}

function addNewDoer(formData) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, error: 'View-only access: you cannot add doers.' };
  try {
    const sheet = sheet_(CONFIG.TABS.DOERS);
    // Only writes columns A-E. Column F (legacy Help Ticket Link) is intentionally
    // left untouched — it's obsolete now that Help Ticket is a native module, not
    // a per-user iframe link, and the Add/Edit Doer form no longer collects it.
    sheet.appendRow([formData.email, formData.name, formData.role, formData.mobile, formData.system || '']);
    return { success: true };
  } catch (error) { console.error('Error in addNewDoer:', error); return { success: false, error: error.toString() }; }
}

function updateDoer(rowIndex, formData) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, error: 'View-only access: you cannot edit doers.' };
  try {
    const sheet = sheet_(CONFIG.TABS.DOERS);
    // Only writes columns A-E — column F (legacy Help Ticket Link) is left alone,
    // same reasoning as addNewDoer() above. Previously this overwrote F with an
    // empty string on every edit since the form no longer sends that field.
    sheet.getRange(rowIndex, 1, 1, 5).setValues([[formData.email, formData.name, formData.role, formData.mobile, formData.system || '']]);
    return { success: true };
  } catch (error) { console.error('Error in updateDoer:', error); return { success: false, error: error.toString() }; }
}

function deleteDoer(rowIndex) {
  const session = getUserSession();
  if (!canEdit_(session)) return { success: false, error: 'View-only access: you cannot delete doers.' };
  try {
    sheet_(CONFIG.TABS.DOERS).deleteRow(rowIndex);
    return { success: true };
  } catch (error) { console.error('Error in deleteDoer:', error); return { success: false, error: error.toString() }; }
}


// ═══════════════════════════════════════════════════════════════════════════
// HELP TICKET — pulls the logged-in user's link from Doer List Column F
// ═══════════════════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════════════════
// HELP TICKET AUTO-LOGIN
// Looks up the logged-in user's email in the Help Ticket System's OWN Auth
// sheet (a separate spreadsheet belonging to that other Apps Script project),
// retrieves the Name/Password it expects, and builds a URL with those as
// query params so that system can auto-login the user without re-entering
// credentials. Falls back to the per-row Column F link (if set) or blank.
// ═══════════════════════════════════════════════════════════════════════════
function getMyHelpTicketLink() {
  const session = getUserSession();
  if (!session) return '';

  const notConfigured =
    CONFIG.HELP_TICKET_WEBAPP_URL.indexOf('PASTE_') === 0 ||
    CONFIG.HELP_TICKET_AUTH_SHEET_ID.indexOf('PASTE_') === 0;

  if (!notConfigured) {
    try {
      const autoLoginUrl = buildHelpTicketAutoLoginUrl_(session.email);
      if (autoLoginUrl) return autoLoginUrl;
    } catch (e) {
      Logger.log('Help Ticket auto-login lookup failed, falling back: ' + e.toString());
    }
  }

  // Fallback: per-user manual link from Doer List Column F, if the admin set one.
  if (session.helpTicketLink) return session.helpTicketLink;
  try {
    const sheet = sheet_(CONFIG.TABS.DOERS);
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][DL_COL.EMAIL].toString().toLowerCase() === session.email.toLowerCase()) {
        return data[i][DL_COL.HELP_LINK] || '';
      }
    }
  } catch (e) {}
  return '';
}

// Finds the matching row (by email) in the Help Ticket System's Auth sheet and
// returns a ready-to-use iframe URL with auto-login query params attached.
// Param names (useremail / username / embedded) are CONFIRMED from that system's
// own Code.gs and index.html — it reads e.parameter.useremail/username, and if
// both are present it skips its own login screen entirely (see autoLoginWithUserData
// in its client JS). No password is needed for this path. embedded=true also hides
// its own top nav bar since our Shell already provides navigation.
// Returns '' if no matching row is found (user not provisioned on that system yet).
function buildHelpTicketAutoLoginUrl_(email) {
  const authSS = SpreadsheetApp.openById(CONFIG.HELP_TICKET_AUTH_SHEET_ID);
  const authSheet = authSS.getSheetByName(CONFIG.HELP_TICKET_AUTH_TAB);
  if (!authSheet) { Logger.log('Help Ticket auth tab not found: ' + CONFIG.HELP_TICKET_AUTH_TAB); return ''; }

  // Auth sheet columns per that system's own Code.gs comment:
  // A=Name, B=Password, C=Department, D=Email, E=Phone, F=Designation, G=Company, H=Location, I=Reporting Manager, J=looker new, K=Role
  const data = authSheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const rowEmail = (data[i][3] || '').toString().trim().toLowerCase();
    if (rowEmail === email.toLowerCase()) {
      const doerName = (data[i][0] || '').toString().trim();
      return CONFIG.HELP_TICKET_WEBAPP_URL +
        '?useremail=' + encodeURIComponent(rowEmail) +
        '&username=' + encodeURIComponent(doerName) +
        '&embedded=true';
    }
  }
  Logger.log('No matching Help Ticket auth row for email: ' + email);
  return '';
}

// ═══════════════════════════════════════════════════════════════════════════
// HELP TICKET — CATEGORY-ROUTED FMS ENGINE  (v2 — step-by-step enforced)
// ═══════════════════════════════════════════════════════════════════════════
// Yeh block PURANE Help Ticket section ko REPLACE karta hai — `const HT_COL`
// se lekar `generateSequentialHelpTicketId_()` tak, aur purana `TICKET_FLOWS`
// + `advanceTicketStage()`. Email functions (sendHelpTicket*Email_) waise rehne do.
//
// v2 mein naya:
//   • Purchase FMS ka poora column mapping (J se BQ tak, 15 stages)
//   • Server-side SEQUENCE GUARD — agla step tabhi chalega jab pichhla Done ho
//   • getAllTicketFlows() — client ek hi call mein saare flows le leta hai
//   • Har stage par `icon` key — UI action column mein icon dikhane ke liye
// ═══════════════════════════════════════════════════════════════════════════


// ─── TAB NAMES — spreadsheet ke tabs se HOOBAHOO match hone chahiye ────────
// ─── TABS AND COLUMNS MAPPING ────────
const HT_TABS = {
  MASTER:   'Help Ticket FMS',
  RM:       'Repair and Maintenance',
  PURCHASE: 'Purchase FMS',
  SCT:      'SCT FMS'
};

const HT_LAYOUT = { HEADER_ROW: 5, FIRST_DATA_ROW: 6, BASE_COLS: 10 };

// Master Sheet Mapping (Column A to J visible, K to O hidden/backend)
// Master Sheet Mapping (Column A to J visible, K to Z khali chhod diye)
const HT_COL = {
  TIMESTAMP: 0, ID: 1, RAISED_BY: 2, RAISED_EMAIL: 3, CATEGORY: 4,
  DESC: 5, STATUS: 6, TAT: 7, OPENED: 8, CLOSED: 9,
  
  // Backend Tracking Columns (Moved far away to Column AA onwards - DO NOT DELETE THESE COLUMNS)
  REMARK: 26, PRIORITY: 27, STAGE: 28, STAGE_DATA: 29, ASSIGNED_TO: 30
};

const HT_MASTER_HEADERS = [
  'Timestamp', 'Ticket ID', 'Raised By', 'Raised By Email', 'Category',
  'Description', 'Status', 'TAT / Expected Closure', 'Opened Date', 'Close',
  'Remark / History', 'Priority', 'Stage', 'Stage Data', 'Assigned To'
];

// FMS Sheets mein Status kis column par hai (Col H = index 8)
const FMS_STATUS_COL_INDEX = 8; 

const HT_CATEGORIES = ['Repair and Maintenance', 'Purchase FMS', 'SCT FMS', 'Assign to Doer'];

const HT_STATUS = {
  RECEIVED: 'Received in MDO',
  OPEN:     'Open',
  ASSIGNED: 'Assigned',
  PENDING:  'Pending',
  DONE:     'Done',
  CLOSED:   'Closed (Resolved)',
  REJECTED: 'Rejected'
};


// ═══════════════════════════════════════════════════════════════════════════
// FLOW DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════════
// col     = stage block ka PLANNED column (1-based). Actual=col+1, Staus=col+2, Delay=col+3
// tatDays = stage current hote hi Planned = aaj + tatDays
// fields  = UI mein maange jaane wale extra inputs
// icon    = UI ke action column ka icon key (HelpTicket.html ke HT_ICONS se match)
// ═══════════════════════════════════════════════════════════════════════════
const TICKET_FLOWS = {

  // ─── REPAIR AND MAINTENANCE ───────────────
  'Repair and Maintenance': {
    sheet: HT_TABS.RM,
    start: 'issue_identified',
    stages: {
      issue_identified: {
        label: 'Identify Issue', owner: 'Repair & Maintenance Team', icon: 'search',
        type: 'action', col: 10 /* J */, tatDays: 1, next: 'approval_check'
      },
      approval_check: {
        label: 'Approval Required?', owner: 'Repair & Maintenance / Approver', icon: 'help',
        type: 'decision', col: 14 /* N */, tatDays: 1,
        options: [
          { value: 'Required',     next: 'approved_by_md' },
          { value: 'Not Required', next: 'assigned_to_doer' }
        ]
      },
      approved_by_md: {
        label: 'Approval by MD', owner: 'MD / Approver', icon: 'shield',
        type: 'decision', col: 18 /* R */, tatDays: 2,
        options: [
          { value: 'Approved', next: 'assigned_to_doer' },
          { value: 'Rejected', next: 'rejected_closed' }
        ]
      },
      rejected_closed: { label: 'Rejected — Closed', type: 'terminal' },

      assigned_to_doer: {
        label: 'Assign to Doer', owner: 'Repair & Maintenance Team', icon: 'userplus',
        type: 'action', col: 22 /* V */, tatDays: 1,
        fields: ['doer', 'assignedDoer'], next: 'process_noted' // Note: Is block mein 5 cols hain (V to Z)
      },
      
      // WARNING: SS me Step 5 (AA se AE) hidden/missing hai. Yahan direct Step 6 aa raha hai.
      // Agar aapki original sheet mein Step 5 hai, toh uska code yahan aayega. 
      // Abhi main direct Step 6 par jump kar raha hu as per screenshot:

      process_noted: {
        label: 'Note Down Complete Process', owner: 'Doer', icon: 'note',
        type: 'action', col: 32 /* AF */, tatDays: 1, next: 'work_done'
      },
      work_done: {
        label: 'Work Done', owner: 'Vendor / Doer', icon: 'tool',
        type: 'action', col: 36 /* AJ */, tatDays: 3, next: 'work_verified'
      },
      work_verified: {
        label: 'Verify Work', owner: 'Repair & Maintenance Team', icon: 'eye',
        type: 'action', col: 40 /* AN */, tatDays: 1, 
        fields: ['remark'], next: 'vendor_recorded' // Extra column AQ (Remark)
      },
      vendor_recorded: {
        label: 'Record Vendor Details & Working Points', owner: 'Doer / Repair & Maintenance',
        icon: 'clipboard', type: 'action', col: 45 /* AS */, tatDays: 1,
        fields: ['vendorName', 'contactNo', 'workingPerson'], next: 'bill_sent' // Extra columns AV, AW, AX
      },
      bill_sent: {
        label: 'Bill Sent to Accounts', owner: 'Repair & Maintenance / Account', icon: 'receipt',
        type: 'action', col: 52 /* AZ */, tatDays: 2, next: 'payment_started'
      },
      payment_started: {
        label: 'Payment Started', owner: 'Accounts', icon: 'card',
        type: 'action', col: 56 /* BD */, tatDays: 7, next: 'closed'
      },
      closed: { label: 'Close', type: 'terminal' }
    }
  },

  // ─── PURCHASE FMS ─────────────────────────
  'Purchase FMS': {
    sheet: HT_TABS.PURCHASE,
    start: 'required_check',
    stages: {
      required_check: {
        label: 'Check Requirement', owner: 'Purchase Team', icon: 'search',
        type: 'action', col: 10 /* J */, tatDays: 1, next: 'approval_check'
      },
      approval_check: {
        label: 'Approval Required?', owner: 'Purchase Team', icon: 'help',
        type: 'decision', col: 14 /* N */, tatDays: 1,
        options: [
          { value: 'Required',     next: 'approved_by_md' },
          { value: 'Not Required', next: 'inform_user' }
        ]
      },
      inform_user: {
        label: 'Confirm to User & Closed', owner: 'Purchase Team', icon: 'message',
        type: 'decision', col: 18 /* R */, tatDays: 1,
        options: [
          { value: 'Not Required', next: 'closed_nr' },
          { value: 'Rejected',     next: 'closed_nr' }
        ]
      },
      closed_nr: { label: 'Closed', type: 'terminal' },

      approved_by_md: {
        label: 'Approval by MD', owner: 'MD / Approver', icon: 'shield',
        type: 'decision', col: 22 /* V */, tatDays: 2,
        options: [
          { value: 'Approved', next: 'vendor_finalized' },
          { value: 'Rejected', next: 'inform_user' }
        ]
      },
      vendor_finalized: {
        label: 'Finalize Vendor / Online Platform', owner: 'Purchase Team', icon: 'store',
        type: 'action', col: 26 /* Z */, tatDays: 2, next: 'self_or_doer'
      },
      self_or_doer: {
        label: 'Self / Assign to Doer', owner: 'Purchase Team', icon: 'userplus',
        type: 'action', col: 30 /* AD */, tatDays: 1,
        fields: ['doerOrSelf'], next: 'po_created' // <--- Yahan doerOrSelf add kar diya h
      },
      po_created: {
        label: 'Create PO', owner: 'Doer / Purchase Team', icon: 'file',
        type: 'action', col: 35 /* AI */, tatDays: 1, next: 'po_approved'
      },
      po_approved: {
        label: 'PO Approval', owner: 'Approver', icon: 'check',
        type: 'action', col: 39 /* AM */, tatDays: 2, next: 'order_placed'
      },
      order_placed: {
        label: 'Place Order', owner: 'Purchase Team', icon: 'cart',
        type: 'action', col: 43 /* AQ */, tatDays: 1, next: 'order_received'
      },
      order_received: {
        label: 'Order Received', owner: 'Vendor / Store Team', icon: 'truck',
        type: 'action', col: 47 /* AU */, tatDays: 5, next: 'physical_check'
      },
      physical_check: {
        label: 'Physical Check', owner: 'Purchase Team / Store', icon: 'eye',
        type: 'action', col: 51 /* AY */, tatDays: 1, next: 'added_inventory'
      },
      added_inventory: {
        label: 'Add in Inventory', owner: 'Store / Inventory Team', icon: 'box',
        type: 'action', col: 55 /* BC */, tatDays: 1, next: 'handover'
      },
      handover: {
        label: 'Handover to Department', owner: 'Store / Purchase Team', icon: 'handover',
        type: 'action', col: 59 /* BG */, tatDays: 1, 
        fields: ['handoverPerson'], next: 'bill_sent' // Extra column BJ (Handover person)
      },
      bill_sent: {
        label: 'Send Bill to Accounts', owner: 'Purchase Team / Store', icon: 'receipt',
        type: 'action', col: 64 /* BL */, tatDays: 2, next: 'payment'
      },
      payment: {
        label: 'Payment', owner: 'Accounts Team', icon: 'card',
        type: 'action', col: 68 /* BP */, tatDays: 7, next: 'done'
      },
      done: { label: 'Done', type: 'terminal' }
    }
  },

  // ─── SCT FMS ─────────────────────────
  // NOTE: SCT sheet mein "Assigned To" wala base column nahi hai — sirf 8
  // base columns (A:Timestamp ... H:TAT). Isliye baseCols:8 flag lagaya hai —
  // createFmsRow_ isko dekh kar sahi column count use karega (neeche patch #3).
  'SCT FMS': {
    sheet: HT_TABS.SCT,
    baseCols: 8,
    start: 'request_approval',
    stages: {
      request_approval: {
        label: 'Request Approval', owner: 'System Team', icon: 'shield',
        type: 'decision', col: 9 /* I */, tatDays: 2,
        options: [
          { value: 'Approved', next: 'create_plan_sheet' },
          { value: 'Rejected', next: 'rejection_closure' }
        ]
      },
      create_plan_sheet: {
        label: 'Create Plan Sheet', owner: 'System Team', icon: 'file',
        type: 'action', col: 13 /* M */, tatDays: 2, next: 'plan_sheet_approval'
      },
      plan_sheet_approval: {
        label: 'Plan Sheet Approval', owner: 'System Team', icon: 'shield',
        type: 'decision', col: 17 /* Q */, tatDays: 2,
        options: [
          { value: 'Approved', next: 'create_system' },
          { value: 'Rejected', next: 'rejection_closure' }
        ]
      },
      create_system: {
        label: 'Create System', owner: 'System Team', icon: 'tool',
        type: 'action', col: 21 /* U */, tatDays: 21, next: 'system_testing'
      },
      system_testing: {
        label: 'System Testing', owner: 'Client / User + System Team', icon: 'eye',
        type: 'action', col: 25 /* Y */, tatDays: 21, next: 'system_golive'
      },
      system_golive: {
        label: 'System Go-Live', owner: 'System Team', icon: 'check',
        type: 'action', col: 29 /* AC */, tatDays: 1,
        fields: ['doerOrSelf'], next: 'system_upgrade'
      },
      system_upgrade: {
        label: 'System Upgrade', owner: 'System Team', icon: 'tool',
        type: 'action', col: 34 /* AH */, tatDays: 180, next: 'next_update'
      },
      next_update: {
        label: 'Next Update', owner: 'System Team', icon: 'clipboard',
        type: 'action', col: 38 /* AL */, tatDays: 30, next: 'closed'
      },
      rejection_closure: {
        label: 'Rejection / Closure', owner: 'System Team', icon: 'message',
        type: 'action', col: 42 /* AP */, tatDays: 1, next: 'closed'
      },
      closed: { label: 'Closed (Resolved)', type: 'terminal' }
    }
  }
};
function getTicketFlowConfig(category) { return TICKET_FLOWS[category] || null; }
function getAllTicketFlows()           { return TICKET_FLOWS; }
function getHelpTicketCategories()     { return HT_CATEGORIES; }

// ═══════════════════════════════════════════════════════════════════════════
// SHEET VISIBILITY — Admin-only FMS tabs
// ═══════════════════════════════════════════════════════════════════════════
// Repair & Maintenance / Purchase FMS / SCT FMS / Help Ticket FMS raw workflow
// sheets — sirf Admin (Full Access) ko in tabs ka access hona chahiye jab woh
// spreadsheet seedha open kare. Baaki sab sirf Help Ticket web app se hi
// interact karte hain, jo in tabs ko kabhi seedha nahi dikhata.
// NOTE: Yeh sirf tab ko HIDE karta hai. Agar kisi user ko is Sheet par Editor
// access diya hua hai, to woh manually unhide kar sakta hai. Asli security ke
// liye non-admin logon ko is Google Sheet par direct sharing access mat dena —
// sirf web app URL se login karayein.
const ADMIN_ONLY_TABS = [
  HT_TABS.MASTER,   // 'Help Ticket FMS'
  HT_TABS.RM,       // 'Repair and Maintenance'
  HT_TABS.PURCHASE, // 'Purchase FMS'
  HT_TABS.SCT       // 'SCT FMS'
];

function onOpen(e) {
  try {
    let email = '';
    try { email = (Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (err) {}
    if (!email) return; // active user pata nahi chala — sheet as-is chhod do

    let accessLevel = 'DOER';
    try {
      const data = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
      for (let i = 1; i < data.length; i++) {
        const rowEmail = String(data[i][DL_COL.EMAIL] || '').trim().toLowerCase();
        if (rowEmail === email) { accessLevel = getUserAccessLevel(data[i][DL_COL.ROLE]); break; }
      }
    } catch (err) { Logger.log('onOpen role lookup failed: ' + err); }

    const ss = ss_();
    const isAdmin = (accessLevel === 'ADMIN_FULL');
    ADMIN_ONLY_TABS.forEach(function(name) {
      const sh = ss.getSheetByName(name);
      if (!sh) return;
      try {
        if (isAdmin) sh.showSheet(); else sh.hideSheet();
      } catch (err) { Logger.log('Could not toggle visibility for ' + name + ': ' + err); }
    });
  } catch (error) {
    Logger.log('onOpen error: ' + error.toString());
  }
}


// ═══════════════════════════════════════════════════════════════════════════
// SHEET HELPERS
// ═══════════════════════════════════════════════════════════════════════════
function helpTicketSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(HT_TABS.MASTER);
  if (!sh) {
    sh = ss.insertSheet(HT_TABS.MASTER);
    sh.getRange(HT_LAYOUT.HEADER_ROW, 1, 1, HT_MASTER_HEADERS.length)
      .setValues([HT_MASTER_HEADERS]).setFontWeight('bold');
    return sh;
  }
  try {
    const need = HT_MASTER_HEADERS.length;
    if (sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns());
    const hdr = sh.getRange(HT_LAYOUT.HEADER_ROW, 1, 1, need).getValues()[0];
    for (let c = HT_COL.REMARK; c < need; c++) {
      if (!hdr[c] || hdr[c].toString().trim() === '') {
        sh.getRange(HT_LAYOUT.HEADER_ROW, c + 1).setValue(HT_MASTER_HEADERS[c]).setFontWeight('bold');
      }
    }
  } catch (e) { Logger.log('Master header check skipped: ' + e); }
  return sh;
}

function fmsSheetFor_(category) {
  const flow = TICKET_FLOWS[category];
  if (!flow || !flow.sheet) return null;
  const sh = ss_().getSheetByName(flow.sheet);
  if (!sh) { Logger.log('FMS tab not found: ' + flow.sheet); return null; }
  return sh;
}

function htFirstEmptyRow_(sheet) {
  const last = sheet.getLastRow();
  if (last < HT_LAYOUT.FIRST_DATA_ROW) return HT_LAYOUT.FIRST_DATA_ROW;
  const ids = sheet.getRange(HT_LAYOUT.FIRST_DATA_ROW, HT_COL.ID + 1,
                             last - HT_LAYOUT.FIRST_DATA_ROW + 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i][0] || ids[i][0].toString().trim() === '') return HT_LAYOUT.FIRST_DATA_ROW + i;
  }
  return last + 1;
}

function findHelpTicketRow_(ticketId) {
  const sheet = helpTicketSheet_();
  const data = sheet.getDataRange().getValues();
  for (let i = HT_LAYOUT.FIRST_DATA_ROW - 1; i < data.length; i++) {
    if (String(data[i][HT_COL.ID]).trim() === String(ticketId).trim()) {
      return { sheet: sheet, rowIndex: i + 1, data: data, row: data[i] };
    }
  }
  return null;
}

function findFmsRow_(sheet, ticketId) {
  if (!sheet) return -1;
  const last = sheet.getLastRow();
  if (last < HT_LAYOUT.FIRST_DATA_ROW) return -1;
  const ids = sheet.getRange(HT_LAYOUT.FIRST_DATA_ROW, HT_COL.ID + 1,
                             last - HT_LAYOUT.FIRST_DATA_ROW + 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]).trim() === String(ticketId).trim()) return HT_LAYOUT.FIRST_DATA_ROW + i;
  }
  return -1;
}

function appendHelpTicketRemark_(sheet, rowIndex, text) {
  const cell = sheet.getRange(rowIndex, HT_COL.REMARK + 1);
  const current = cell.getValue();
  cell.setValue(current ? (current + '\n' + text) : text);
}

function htTimestamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
}

function htDaysBetween_(from, to) {
  if (!(from instanceof Date) || isNaN(from) || !(to instanceof Date) || isNaN(to)) return '';
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86400000);
}

function generateSequentialHelpTicketId_(sheet) {
  const last = sheet.getLastRow();
  let maxNum = 0;
  if (last >= HT_LAYOUT.FIRST_DATA_ROW) {
    const ids = sheet.getRange(HT_LAYOUT.FIRST_DATA_ROW, HT_COL.ID + 1,
                               last - HT_LAYOUT.FIRST_DATA_ROW + 1, 1).getValues();
    ids.forEach(function(r) {
    
      const val = String(r[0] || '');
      const n = parseInt(val, 10); 
      if (!isNaN(n) && n > maxNum) maxNum = n;
    });
  }
  // Ab sirf number return hoga (e.g., 1, 2, 3...)
  return String(maxNum + 1);
}


// ═══════════════════════════════════════════════════════════════════════════
// FMS ROW CREATION + STAGE WRITE-BACK
// ═══════════════════════════════════════════════════════════════════════════
function createFmsRow_(category, baseValues) {
  const sheet = fmsSheetFor_(category);
  if (!sheet) return -1;

  const ticketId = baseValues[HT_COL.ID];
  const existing = findFmsRow_(sheet, ticketId);
  if (existing !== -1) return existing;

  const row = htFirstEmptyRow_(sheet);
  const flow = TICKET_FLOWS[category];

  // RM / Purchase FMS sheets: 9 base columns (A:Timestamp ... I:TAT, incl. Assigned To at G).
  // SCT FMS sheet: no "Assigned To" column — base is only 8 columns (A:Timestamp ... H:TAT).
  const base = (flow && flow.baseCols === 8)
    ? [
        baseValues[HT_COL.TIMESTAMP],    // A: Timestamp
        baseValues[HT_COL.ID],           // B: Ticket ID
        baseValues[HT_COL.RAISED_BY],    // C: Raised By
        baseValues[HT_COL.RAISED_EMAIL], // D: Raised By Email
        baseValues[HT_COL.CATEGORY],     // E: Category
        baseValues[HT_COL.DESC],         // F: Description
        HT_STATUS.OPEN,                  // G: Status
        baseValues[HT_COL.TAT]           // H: TAT / Expected Closure
      ]
    : [
        baseValues[HT_COL.TIMESTAMP],    // A: Timestamp
        baseValues[HT_COL.ID],           // B: Ticket ID
        baseValues[HT_COL.RAISED_BY],    // C: Raised By
        baseValues[HT_COL.RAISED_EMAIL], // D: Raised By Email
        baseValues[HT_COL.CATEGORY],     // E: Category
        baseValues[HT_COL.DESC],         // F: Description
        baseValues[HT_COL.ASSIGNED_TO],  // G: Assigned To
        HT_STATUS.OPEN,                  // H: Status
        baseValues[HT_COL.TAT]           // I: TAT / Expected Closure
      ];

  sheet.getRange(row, 1, 1, base.length).setValues([base]);

  if (flow) htActivateStage_(flow.sheet, row, flow.stages[flow.start].label, new Date(), flow.stages[flow.start].tatDays);
  return row;
}

function htActivateStage_(sheetName, row, stageLabel, fromDate, tatDays) {
  const block = fmsBlockByLabel_(sheetName, stageLabel);
  if (!block) return;
  const sh = ss_().getSheetByName(sheetName);
  if (block.plannedCol) {
    const planned = new Date(fromDate.getTime());
    planned.setDate(planned.getDate() + (tatDays || 1));
    sh.getRange(row, block.plannedCol).setValue(planned);
  }
  if (block.statusCol && !sh.getRange(row, block.statusCol).getValue()) {
    sh.getRange(row, block.statusCol).setValue(HT_STATUS.PENDING);
  }
}

function htCompleteStage_(sheetName, row, stageLabel, statusText, actualDate, extraValues) {
  const block = fmsBlockByLabel_(sheetName, stageLabel);
  if (!block) return;
  const sh = ss_().getSheetByName(sheetName);
  if (block.actualCol) sh.getRange(row, block.actualCol).setValue(actualDate);
  if (block.statusCol) sh.getRange(row, block.statusCol).setValue(statusText);
  if (block.delayCol && block.plannedCol) {
    const planned = sh.getRange(row, block.plannedCol).getValue();
    const diff = htDaysBetween_(planned, actualDate);
    sh.getRange(row, block.delayCol).setValue(diff === '' ? '' : Math.max(0, diff));
  }
  (block.extra || []).forEach(function(f) {
    const val = extraValues ? extraValues[f.header] : undefined;
    if (val !== undefined && val !== null && String(val).trim() !== '') sh.getRange(row, f.colIndex).setValue(val);
  });
}


// ═══════════════════════════════════════════════════════════════════════════
// STEP 1 — Ticket raise
// ═══════════════════════════════════════════════════════════════════════════
function raiseHelpTicket(formData) {
  const session = ensureUserSession_();
  if (!session) return { success: false, message: 'Not authenticated' };

  try {
    const sheet    = helpTicketSheet_();
    const now      = new Date();
    const ticketId = generateSequentialHelpTicketId_(sheet);

    // Users ab category nahi chunte — har naya ticket "Received in MDO" se
    // start hota hai. Sirf Admin (Full Access) routeHelpTicket() se category
    // decide karega. Isliye category/assignedTo/tatDate client se aaye bhi
    // to yahan jaan-bujh kar ignore kiye ja rahe hain.
    const row = new Array(31).fill('');
    row[HT_COL.TIMESTAMP]    = now;
    row[HT_COL.ID]           = ticketId;
    row[HT_COL.RAISED_BY]    = session.name;
    row[HT_COL.RAISED_EMAIL] = session.email;
    row[HT_COL.CATEGORY]     = '';
    row[HT_COL.DESC]         = formData.description || '';
    row[HT_COL.ASSIGNED_TO]  = '';
    row[HT_COL.STATUS]       = HT_STATUS.RECEIVED;
    row[HT_COL.TAT]          = '';
    row[HT_COL.OPENED]       = '';
    row[HT_COL.CLOSED]       = '';
    row[HT_COL.REMARK]       = htTimestamp_() + ' - Ticket raised by ' + session.name + ' (awaiting Admin review)';
    row[HT_COL.PRIORITY]     = formData.priority || 'Medium';
    row[HT_COL.STAGE]        = '';
    row[HT_COL.STAGE_DATA]   = '';

    if (sheet.getMaxColumns() < 31) {
      sheet.insertColumnsAfter(sheet.getMaxColumns(), 31 - sheet.getMaxColumns());
    }

    sheet.getRange(htFirstEmptyRow_(sheet), 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();

    try { sendHelpTicketRaisedEmail_(ticketId, session.name, '', formData.description); } catch(e){}

    return { success: true, ticketId: ticketId };
  } catch (error) {
    Logger.log('raiseHelpTicket error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Tickets fetch
// ═══════════════════════════════════════════════════════════════════════════
function getMyHelpTickets() {
  const session = ensureUserSession_();
  if (!session) return [];
  const accessLevel = session.accessLevel || getUserAccessLevel(session.role);

  try {
    const sheet = helpTicketSheet_();
    const data = sheet.getDataRange().getValues().slice(HT_LAYOUT.FIRST_DATA_ROW - 1);
    const userName = session.name.trim().toLowerCase();
    const tz = Session.getScriptTimeZone();

    const fmtDT = function(v) { return (v instanceof Date && !isNaN(v)) ? Utilities.formatDate(v, tz, 'dd/MM/yyyy HH:mm') : ''; };
    const fmtD  = function(v) { return (v instanceof Date && !isNaN(v)) ? Utilities.formatDate(v, tz, 'dd/MM/yyyy') : ''; };

    const filtered = data.filter(function(row) {
      if (!row[HT_COL.ID]) return false;
      if (accessLevel === 'ADMIN_FULL' || accessLevel === 'ADMIN_VIEW' || accessLevel === 'TL') return true;
      const raisedBy   = (row[HT_COL.RAISED_BY]   || '').toString().trim().toLowerCase();
      const assignedTo = (row[HT_COL.ASSIGNED_TO] || '').toString().trim().toLowerCase();
      return raisedBy === userName || assignedTo === userName;
    });

    // User-facing simplified status: Open / In Progress / Closed
    return filtered.map(function(row) {
      const status = row[HT_COL.STATUS] || '';
      let userStatus = 'Open';
      if (status === 'Closed (Resolved)' || status === 'Rejected') userStatus = 'Closed';
      else if (status === 'Pending' || status === 'Done') userStatus = 'In Progress';

      return {
        id:          row[HT_COL.ID],
        timestamp:   fmtDT(row[HT_COL.TIMESTAMP]),
        raisedBy:    row[HT_COL.RAISED_BY],
        raisedEmail: row[HT_COL.RAISED_EMAIL],
        category:    row[HT_COL.CATEGORY] || '',
        description: row[HT_COL.DESC],
        status:      status,
        userStatus:  userStatus,
        tat:         fmtD(row[HT_COL.TAT]),
        opened:      fmtDT(row[HT_COL.OPENED]),
        closed:      fmtDT(row[HT_COL.CLOSED]),
        priority:    row[HT_COL.PRIORITY] || 'Medium',
        stage:       row[HT_COL.STAGE] || '',
        assignedTo:  row[HT_COL.ASSIGNED_TO] || ''
      };
    });
  } catch (error) {
    console.error('getMyHelpTickets error:', error);
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STEP 2 — Routing (bina category wale tickets ke liye)
// ═══════════════════════════════════════════════════════════════════════════
function routeHelpTicket(ticketId, category, assignedTo, tatDate) {
  const session = ensureUserSession_();
  const accessLevel = session ? (session.accessLevel || getUserAccessLevel(session.role)) : '';
  if (accessLevel !== 'ADMIN_FULL') return { success: false, message: 'Only Admin (Full Access) can categorize / route tickets.' };
  if (HT_CATEGORIES.indexOf(category) === -1) return { success: false, message: 'Unknown category: ' + category };

  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };
    const sheet = found.sheet, rowIndex = found.rowIndex;
    const flow = TICKET_FLOWS[category] || null;

    sheet.getRange(rowIndex, HT_COL.CATEGORY + 1).setValue(category);
    sheet.getRange(rowIndex, HT_COL.OPENED + 1).setValue(new Date());
    if (tatDate) sheet.getRange(rowIndex, HT_COL.TAT + 1).setValue(tatDate);

    if (category === 'Assign to Doer') {
      sheet.getRange(rowIndex, HT_COL.ASSIGNED_TO + 1).setValue(assignedTo || '');
      sheet.getRange(rowIndex, HT_COL.STATUS + 1).setValue(HT_STATUS.ASSIGNED);
    } else {
      sheet.getRange(rowIndex, HT_COL.STATUS + 1).setValue(HT_STATUS.OPEN);
      if (flow) {
        sheet.getRange(rowIndex, HT_COL.STAGE + 1).setValue(flow.start);
        sheet.getRange(rowIndex, HT_COL.STAGE_DATA + 1)
             .setValue(JSON.stringify({ current: flow.start, history: {} }));
      }
    }

    appendHelpTicketRemark_(sheet, rowIndex, htTimestamp_() + ' - Routed to: ' + category +
      (assignedTo ? (' (assigned to ' + assignedTo + ')') : '') + ' by ' + session.name);

    if (flow && flow.sheet) {
      const fresh = sheet.getRange(rowIndex, 1, 1, HT_MASTER_HEADERS.length).getValues()[0];
      createFmsRow_(category, fresh);
    }

    if (category === 'Assign to Doer' && assignedTo) {
      try { sendHelpTicketAssignedEmail_(ticketId, assignedTo, found.row[HT_COL.DESC], session.name); }
      catch (e) { Logger.log('Assign notify failed: ' + e); }
    }

    SpreadsheetApp.flush();
    return { success: true };
  } catch (error) {
    Logger.log('routeHelpTicket error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}


function advanceTicketStage(ticketId, stageKey, payload) {
  const session = ensureUserSession_();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot update stage.' };

  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };
    const sheet = found.sheet, rowIndex = found.rowIndex;
    const category = found.row[HT_COL.CATEGORY];
    const flowDef = TICKET_FLOWS[category];
    if (!flowDef) return { success: false, message: 'This category has no tracked flow.' };
    const stage = flowDef.stages[stageKey];
    if (!stage) return { success: false, message: 'Invalid stage: ' + stageKey };

    const currentKey = (found.row[HT_COL.STAGE] || '').toString().trim() || flowDef.start;
    if (currentKey !== stageKey) {
      const curDef = flowDef.stages[currentKey];
      const already = !!(function() {
        try { return (JSON.parse(found.row[HT_COL.STAGE_DATA] || '{}').history || {})[stageKey]; }
        catch (e) { return null; }
      })();
      return { success: false, message: already ? 'This step is already marked Done.' : 'Complete "' + (curDef ? curDef.label : currentKey) + '" first.' };
    }

    let nextKey = null, statusText = HT_STATUS.DONE;
    if (stage.type === 'decision') {
      if (!payload || !payload.value) return { success: false, message: 'Please choose an option.' };
      const opt = (stage.options || []).filter(function(o) { return o.value === payload.value; })[0];
      if (!opt) return { success: false, message: 'Invalid option: ' + payload.value };
      nextKey = opt.next;
      statusText = payload.value;
    } else {
      nextKey = stage.next || null;
    }

    // FIX 3: Field Validation aur Mapping proper ki gayi h
    const extra = {};
    if (stage.fields && stage.fields.length > 0) {
        const missing = [];
        stage.fields.forEach(function(fKey) {
            if (!payload[fKey] || String(payload[fKey]).trim() === '') {
                const label = (HT_FIELD_DEFS[fKey] || {label: fKey}).label;
                missing.push(label);
            }
        });
        if (missing.length > 0) return { success: false, message: 'Please fill: ' + missing.join(', ') };

        const fmsSheetName = flowDef.sheet;
        const block = fmsSheetName ? fmsBlockByLabel_(fmsSheetName, stage.label) : null;
        if (block && block.extra && block.extra.length > 0) {
            stage.fields.forEach(function(fKey, i) {
                if (block.extra[i]) {
                    extra[block.extra[i].header] = payload[fKey];
                }
            });
        }
    }

    let actualDate = new Date();
    if (payload && payload.date && payload.date.trim()) {
      const p = payload.date.trim().split(/[\/\-]/);
      if (p.length === 3) {
        const d = new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
        if (!isNaN(d)) actualDate = d;
      }
    }

    let stageData = {};
    try { if (found.row[HT_COL.STAGE_DATA]) stageData = JSON.parse(found.row[HT_COL.STAGE_DATA]); } catch (e) {}
    if (!stageData.history) stageData.history = {};
    const record = { extra: extra, value: payload && payload.value, remark: payload && payload.remark };
    record.date = Utilities.formatDate(actualDate, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
    record.by = session.name;
    stageData.history[stageKey] = record;
    stageData.current = nextKey;

    sheet.getRange(rowIndex, HT_COL.STAGE + 1).setValue(nextKey || stageKey);
    sheet.getRange(rowIndex, HT_COL.STAGE_DATA + 1).setValue(JSON.stringify(stageData));
    
    // Agar "Doer" type select hua to assignedTo update karna hai
    if (payload.assignedDoer || payload.doer) {
        const newDoer = payload.assignedDoer || payload.doer;
        sheet.getRange(rowIndex, HT_COL.ASSIGNED_TO + 1).setValue(newDoer);
    }

    const nextStageDef = nextKey ? flowDef.stages[nextKey] : null;
    const isTerminal = !nextStageDef || nextStageDef.type === 'terminal';

    if (flowDef.sheet) {
      const fmsSh = ss_().getSheetByName(flowDef.sheet);
      let fmsRow = findFmsRow_(fmsSh, ticketId);
      if (fmsRow === -1) {
        const fresh = sheet.getRange(rowIndex, 1, 1, HT_MASTER_HEADERS.length).getValues()[0];
        fmsRow = createFmsRow_(category, fresh);
      }
      if (fmsRow !== -1) {
        htCompleteStage_(flowDef.sheet, fmsRow, stage.label, statusText, actualDate, extra);
        if (!isTerminal) htActivateStage_(flowDef.sheet, fmsRow, nextStageDef.label, actualDate, nextStageDef.tatDays);
        if (isTerminal) {
          const rejected = (statusText === 'Rejected') || (nextStageDef && /reject/i.test(nextStageDef.label || ''));
          fmsSh.getRange(fmsRow, FMS_STATUS_COL_INDEX).setValue(rejected ? HT_STATUS.REJECTED : HT_STATUS.CLOSED);
        }
      }
    }

    appendHelpTicketRemark_(sheet, rowIndex, htTimestamp_() + ' - ' + stage.label + ' → ' + statusText + ' by ' + session.name +
      ((payload && payload.remark && payload.remark.trim()) ? (' — ' + payload.remark.trim()) : ''));

    if (isTerminal) {
      const rejected2 = (statusText === 'Rejected') || (nextStageDef && /reject/i.test(nextStageDef.label || ''));
      const finalStatus = rejected2 ? HT_STATUS.REJECTED : HT_STATUS.CLOSED;
      sheet.getRange(rowIndex, HT_COL.STATUS + 1).setValue(finalStatus);
      sheet.getRange(rowIndex, HT_COL.CLOSED + 1).setValue(actualDate);
      appendHelpTicketRemark_(sheet, rowIndex, htTimestamp_() + ' - Flow completed, ticket ' + finalStatus);
      try { sendHelpTicketClosedEmail_(ticketId, found.row[HT_COL.RAISED_EMAIL], 'Flow completed: ' + stage.label); } catch (e) {}
    }

    SpreadsheetApp.flush();
    return { success: true, nextStage: nextKey, isTerminal: isTerminal, stageLabel: stage.label, statusText: statusText };
  } catch (error) {
    Logger.log('advanceTicketStage error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PROGRESS / CLOSE / REOPEN / DELETE
// ═══════════════════════════════════════════════════════════════════════════
function updateHelpTicketProgress(ticketId, status, remark) {
  const session = ensureUserSession_();
  if (!session) return { success: false, message: 'Not authenticated' };
  const allowed = [HT_STATUS.PENDING, HT_STATUS.DONE, HT_STATUS.OPEN];
  if (allowed.indexOf(status) === -1) return { success: false, message: 'Invalid status: ' + status };

  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };

    found.sheet.getRange(found.rowIndex, HT_COL.STATUS + 1).setValue(status);
    appendHelpTicketRemark_(found.sheet, found.rowIndex,
      htTimestamp_() + ' - ' + session.name + ' set status to ' + status + (remark ? (': ' + remark) : ''));

    const fms = fmsSheetFor_(found.row[HT_COL.CATEGORY]);
    if (fms) {
      const r = findFmsRow_(fms, ticketId);
      if (r !== -1) fms.getRange(r, FMS_STATUS_COL_INDEX).setValue(status);
    }

    SpreadsheetApp.flush();
    return { success: true };
  } catch (error) {
    Logger.log('updateHelpTicketProgress error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

function closeHelpTicket(ticketId, remark) {
  const session = ensureUserSession_();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot close tickets.' };
  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };

    found.sheet.getRange(found.rowIndex, HT_COL.STATUS + 1).setValue(HT_STATUS.CLOSED);
    found.sheet.getRange(found.rowIndex, HT_COL.CLOSED + 1).setValue(new Date());
    appendHelpTicketRemark_(found.sheet, found.rowIndex,
      htTimestamp_() + ' - Closed (Resolved) by ' + session.name + (remark ? (': ' + remark) : ''));

    const fms = fmsSheetFor_(found.row[HT_COL.CATEGORY]);
    if (fms) {
      const r = findFmsRow_(fms, ticketId);
      if (r !== -1) fms.getRange(r, FMS_STATUS_COL_INDEX).setValue(HT_STATUS.CLOSED);
    }

    SpreadsheetApp.flush();
    try { sendHelpTicketClosedEmail_(ticketId, found.row[HT_COL.RAISED_EMAIL], remark); }
    catch (e) { Logger.log('Close notify failed: ' + e); }
    return { success: true };
  } catch (error) {
    Logger.log('closeHelpTicket error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}

function reopenHelpTicket(ticketId, remark) {
  const session = ensureUserSession_();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot reopen tickets.' };
  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };
    const category = found.row[HT_COL.CATEGORY];
    const newStatus = (category === 'Assign to Doer') ? HT_STATUS.ASSIGNED : HT_STATUS.OPEN;

    found.sheet.getRange(found.rowIndex, HT_COL.STATUS + 1).setValue(newStatus);
    found.sheet.getRange(found.rowIndex, HT_COL.CLOSED + 1).setValue('');
    appendHelpTicketRemark_(found.sheet, found.rowIndex,
      htTimestamp_() + ' - Reopened by ' + session.name + (remark ? (': ' + remark) : ''));

    const fms = fmsSheetFor_(category);
    if (fms) {
      const r = findFmsRow_(fms, ticketId);
      if (r !== -1) fms.getRange(r, FMS_STATUS_COL_INDEX).setValue(newStatus);
    }

    SpreadsheetApp.flush();
    return { success: true };
  } catch (error) { return { success: false, message: error.toString() }; }
}

function deleteHelpTicket(ticketId) {
  const session = ensureUserSession_();
  const accessLevel = session ? (session.accessLevel || getUserAccessLevel(session.role)) : '';
  if (accessLevel !== 'ADMIN_FULL') return { success: false, message: 'Only Admin (Full Access) can delete tickets.' };
  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };

    const fms = fmsSheetFor_(found.row[HT_COL.CATEGORY]);
    if (fms) {
      const r = findFmsRow_(fms, ticketId);
      if (r !== -1) fms.deleteRow(r);
    }
    found.sheet.deleteRow(found.rowIndex);
    return { success: true };
  } catch (error) { return { success: false, message: error.toString() }; }
}


// ═══════════════════════════════════════════════════════════════════════════
// DIAGNOSTIC — Apps Script editor se manually chalao
// ═══════════════════════════════════════════════════════════════════════════
function debugFmsMapping_() {
  const ss = ss_();
  [HT_TABS.MASTER, HT_TABS.RM, HT_TABS.PURCHASE].forEach(function(name) {
    const sh = ss.getSheetByName(name);
    Logger.log('Tab "' + name + '": ' + (sh ? ('OK, lastRow=' + sh.getLastRow() + ', lastCol=' + sh.getLastColumn()) : 'NOT FOUND'));
  });

  ['Repair and Maintenance', 'Purchase FMS'].forEach(function(cat) {
    const sh = ss.getSheetByName(TICKET_FLOWS[cat].sheet);
    if (!sh) return;
    Logger.log('--- ' + cat + ' ---');
    const flow = TICKET_FLOWS[cat];
    Object.keys(flow.stages).forEach(function(k) {
      const s = flow.stages[k];
      if (!s.col) { Logger.log('  ' + k + ' → (terminal, no column)'); return; }
      const banner = sh.getRange(1, s.col).getValue();
      const hdr    = sh.getRange(HT_LAYOUT.HEADER_ROW, s.col).getValue();
      const ok = String(banner).trim().toLowerCase() === String(s.label).trim().toLowerCase() ? 'MATCH' : 'CHECK';
      Logger.log('  [' + ok + '] ' + k + ' → col ' + s.col + ' | sheet says "' + banner + '" | header "' + hdr + '"');
    });
  });
}

function ensureUserSession_() { return getUserSession(); }

// Builds the session from the signed-in Google email → Doer List row (role from Column C)
function buildSessionFromActiveUser_() {
  const email = activeEmail_();
  if (!email) return null;
  try {
    const data = sheet_(CONFIG.TABS.DOERS).getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][DL_COL.EMAIL] || '').trim().toLowerCase() === email) {
        const roleText = data[i][DL_COL.ROLE];
        const userData = {
          email: data[i][DL_COL.EMAIL],
          name: data[i][DL_COL.NAME],
          role: roleText,
          accessLevel: getUserAccessLevel(roleText),
          helpTicketLink: data[i][DL_COL.HELP_LINK] || ''
        };
        setUserSession(userData);
        return userData;
      }
    }
  } catch (e) { Logger.log('buildSessionFromActiveUser_ failed: ' + e); }
  return null;
}

function getTicketStepDetails(ticketId) {
  const session = ensureUserSession_();
  if (!session) return { success: false, message: 'Not authenticated' };

  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };

    const row = found.row;
    const category = row[HT_COL.CATEGORY];
    const flow = TICKET_FLOWS[category] || null;
    const tz = Session.getScriptTimeZone();

    const fmtD = function(v) {
      if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, tz, 'dd/MM/yyyy');
      return v ? String(v) : '';
    };

    const ticket = {
      id:          row[HT_COL.ID],
      raisedBy:    row[HT_COL.RAISED_BY],
      email:       row[HT_COL.RAISED_EMAIL],
      category:    category,
      description: row[HT_COL.DESC],
      assignedTo:  row[HT_COL.ASSIGNED_TO],
      status:      row[HT_COL.STATUS],
      priority:    row[HT_COL.PRIORITY],
      tat:         fmtD(row[HT_COL.TAT]),
      opened:      fmtD(row[HT_COL.OPENED]),
      closed:      fmtD(row[HT_COL.CLOSED]),
      timestamp:   (row[HT_COL.TIMESTAMP] instanceof Date)
                     ? Utilities.formatDate(row[HT_COL.TIMESTAMP], tz, 'dd/MM/yyyy HH:mm')
                     : String(row[HT_COL.TIMESTAMP] || ''),
      remark:      row[HT_COL.REMARK] || ''
    };

    if (!flow) return { success: true, ticket: ticket, steps: [], current: null, canEdit: canEdit_(session) };

    let stageData = {};
    try { stageData = JSON.parse(row[HT_COL.STAGE_DATA] || '{}'); } catch (e) {}
    const history = stageData.history || {};
    const currentKey = (row[HT_COL.STAGE] || '').toString().trim() || flow.start;

    let fmsRow = -1;
    const fmsSheet = fmsSheetFor_(category);
    if (fmsSheet) fmsRow = findFmsRow_(fmsSheet, ticketId);

    // FIX 1: Sheet columns ek hi baar read hongi -> Ultra Fast Loading
    let allBlocks = [];
    if (flow.sheet) allBlocks = fmsSheetBlocks_(flow.sheet);

    const steps = [];
    let key = flow.start, idx = 0;
    const guard = {};
    while (key && flow.stages[key] && !guard[key]) {
      guard[key] = true;
      const st = flow.stages[key];
      if (st.type === 'terminal') break;
      idx++;
      const rec = history[key] || null;
      const isCurrent = (key === currentKey);

      // Cached block use karega (No loop API calls)
      const block = allBlocks.filter(function(b) {
          return b.label.trim().toLowerCase() === st.label.trim().toLowerCase();
      })[0] || null;

      let planned = '', actual = '', sheetStatus = '', delay = '', extraLive = {};
      if (block && fmsSheet && fmsRow !== -1) {
          if (block.plannedCol) planned = fmtD(fmsSheet.getRange(fmsRow, block.plannedCol).getValue());
          if (block.actualCol) actual = fmtD(fmsSheet.getRange(fmsRow, block.actualCol).getValue());
          if (block.statusCol) sheetStatus = String(fmsSheet.getRange(fmsRow, block.statusCol).getValue() || '');
          if (block.delayCol) { const d = fmsSheet.getRange(fmsRow, block.delayCol).getValue(); delay = (d === '' || d === null) ? '' : String(d); }
          (block.extra || []).forEach(function(f) {
            const v = fmsSheet.getRange(fmsRow, f.colIndex).getValue();
            if (v !== '') extraLive[f.header] = v;
          });
      }

      steps.push({
        key: key, index: idx, label: st.label, owner: st.owner || '',
        type: st.type, options: st.options || [],
        fields: st.fields || [], // FIX 2: Missing fields ab form me bhejega
        extraFields: block ? block.extra.map(function(f) { return f.header; }) : [],
        planned: planned, actual: actual, sheetStatus: sheetStatus, delay: delay,
        extraLive: extraLive, record: rec,
        state: rec ? 'done' : (isCurrent ? 'current' : 'locked')
      });

      if (isCurrent) break;
      if (!rec) break;
      key = (st.type === 'decision')
        ? (((st.options || []).filter(function(o) { return o.value === rec.value; })[0]) || {}).next
        : st.next;
    }

    const current = steps.filter(function(s) { return s.state === 'current'; })[0] || null;
    return { success: true, ticket: ticket, steps: steps, current: current, canEdit: canEdit_(session) };
  } catch (error) {
    Logger.log('getTicketStepDetails error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}
// Update modal mein Status = "Pending" chuna gaya — step advance nahi hoga,
// sirf remark log hoga aur FMS ka Staus cell Pending set rahega.
function saveStepRemark(ticketId, stageKey, payload) {
  const session = ensureUserSession_();
  if (!canEdit_(session)) return { success: false, message: 'View-only access: you cannot update steps.' };

  try {
    const found = findHelpTicketRow_(ticketId);
    if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };
    const category = found.row[HT_COL.CATEGORY];
    const flowDef = TICKET_FLOWS[category];
    const stage = flowDef ? flowDef.stages[stageKey] : null;
    if (!stage) return { success: false, message: 'Invalid step.' };

    const note = (payload && payload.remark) ? payload.remark.trim() : '';
    appendHelpTicketRemark_(found.sheet, found.rowIndex,
      htTimestamp_() + ' - ' + stage.label + ' still Pending' + (note ? (': ' + note) : '') + ' — ' + session.name);

    if (flowDef.sheet) {
      const block = fmsBlockByLabel_(flowDef.sheet, stage.label);
      if (block && block.statusCol) {
        const r = findFmsRow_(ss_().getSheetByName(flowDef.sheet), ticketId);
        if (r !== -1) ss_().getSheetByName(flowDef.sheet).getRange(r, block.statusCol).setValue(HT_STATUS.PENDING);
      }
    }

    SpreadsheetApp.flush();
    return { success: true };
  } catch (error) {
    Logger.log('saveStepRemark error: ' + error.toString());
    return { success: false, message: error.toString() };
  }
}
// Row2 (merged label banner) se stage-block boundaries detect karta hai, phir
// position se Planned/Actual/Staus/Delay + extra fields nikaalta hai — koi
// hardcoded column number nahi, sheet jaisi ho waisa hi kaam karega.
function fmsSheetBlocks_(sheetName) {
  const sh = ss_().getSheetByName(sheetName);
  if (!sh) return [];
  const lastCol = sh.getLastColumn();
  const row2 = sh.getRange(2, 1, 1, lastCol).getValues()[0];
  const row6 = sh.getRange(HT_LAYOUT.HEADER_ROW + 1, 1, 1, lastCol).getValues()[0];

  const starts = [];
  for (let c = HT_LAYOUT.BASE_COLS; c < lastCol; c++) {
    if (String(row2[c] || '').trim() !== '') starts.push(c);
  }

  return starts.map(function(startIdx, i) {
    const endIdx = (i + 1 < starts.length) ? starts[i + 1] : lastCol;
    const cols = [];
    for (let c = startIdx; c < endIdx; c++) cols.push({ colIndex: c + 1, header: String(row6[c] || '').trim() });
    return {
      label: String(row2[startIdx] || '').trim(),
      plannedCol: cols[0] ? cols[0].colIndex : null,
      actualCol:  cols[1] ? cols[1].colIndex : null,
      statusCol:  cols[2] ? cols[2].colIndex : null,
      delayCol:   cols.length > 3 ? cols[cols.length - 1].colIndex : null,
      extra:      cols.length > 4 ? cols.slice(3, cols.length - 1) : []   // [{colIndex, header}]
    };
  });
}

function fmsBlockByLabel_(sheetName, label) {
  return fmsSheetBlocks_(sheetName)
    .filter(function(b) { return b.label.trim().toLowerCase() === label.trim().toLowerCase(); })[0] || null;
}

// Frontend ke liye — current step ka form dynamically batata hai, jitne bhi
// extra columns sheet me hon, sab yahi se aayenge.
function getStepFormFields(ticketId) {
  const session = ensureUserSession_();
  if (!session) return { success: false, message: 'Not authenticated' };
  const found = findHelpTicketRow_(ticketId);
  if (!found) return { success: false, message: 'Ticket not found: ' + ticketId };
  const category = found.row[HT_COL.CATEGORY];
  const flow = TICKET_FLOWS[category];
  if (!flow) return { success: false, message: 'No flow for this category.' };

  const currentKey = (found.row[HT_COL.STAGE] || '').toString().trim() || flow.start;
  const stage = flow.stages[currentKey];
  if (!stage || stage.type === 'terminal') return { success: true, stage: null };

  let extra = [];
  if (flow.sheet) {
    const block = fmsBlockByLabel_(flow.sheet, stage.label);
    if (block) extra = block.extra.map(function(f) { return f.header; });
  }
  return {
    success: true,
    stage: { key: currentKey, label: stage.label, owner: stage.owner || '', type: stage.type, options: stage.options || [], extraFields: extra }
  };
}
