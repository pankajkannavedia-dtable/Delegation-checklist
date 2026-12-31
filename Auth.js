/**
 * LOGIN AND PERMISSIONS
 * IDs, passwords and roles come from the VIBGYOR Control Center (AUTH_USERS, AUTH_ROLES, AUTH_USER_ACCESS).
 * Doers (name, email, mobile) are also read from the Control Center sheet. The "Doer List" tab here is not used.
 * Tasks are linked to people by FULL_NAME.
 *
 * The page keeps a signed token and sends it with every call: api(token, functionName, args).
 * Server functions refuse to run without it (requireLogin_).
 */
const HUB_API_URL = 'https://script.google.com/macros/s/AKfycbxTx2q9ri1BFTnKXEW17euSr-3dNHCzfzRh9zZgbRRZS4qHa2bMRDJyEeMOOzQSAbde/exec';
const CENTRAL_SS_ID = '1HaWqu41QB3yj0ysR4xInYOBgGiEceuxv_ZBKT2XWXL4';   // Control Center sheet (read only here)
const SYSTEM_IDS = ['DELEGATION', 'CHECKLIST', 'HELP_TICKET'];
const TOKEN_HOURS = 8;

/* Control Center role code -> access level used in this app, and the role name shown on screen. */
const LEVELS = { ADMIN: 'ADMIN_FULL', VIEWER: 'ADMIN_VIEW', TL: 'TL', DOER: 'DOER', USER: 'DOER' };
const ROLE_TEXT = {
  ADMIN_FULL: 'Admin Login with Full Access', ADMIN_VIEW: 'Admin Login with View Access', TL: 'TL', DOER: 'Doer'
};

/* Every function a page may call, with the system(s) whose role allows it. */
const DLG_ = ['DELEGATION'], CHK_ = ['CHECKLIST'], HLP_ = ['HELP_TICKET'];
const ANY_ = ['DELEGATION', 'CHECKLIST', 'HELP_TICKET'];

let REQUEST_USER_ = null;   // set for the duration of one api() call

function apiMap_() {
  return {
    getData: [getData, DLG_], assignTaskWithAttachments: [assignTaskWithAttachments, DLG_],
    addMDRemarkWithStatus: [addMDRemarkWithStatus, DLG_], addEARemark: [addEARemark, DLG_],
    preUploadTaskFiles: [preUploadTaskFiles, DLG_], sendTaskReminderEmail: [sendTaskReminderEmail, DLG_],
    updateTaskDateWithImage: [updateTaskDateWithImage, DLG_], updateTaskDate: [updateTaskDate, DLG_],
    uploadImageToDrive: [uploadImageToDrive, ANY_], reassignTask: [reassignTask, DLG_], approveTask: [approveTask, DLG_],
    disapproveTask: [disapproveTask, DLG_], deleteDelegatedTask: [deleteDelegatedTask, DLG_], getDoerData: [getDoerData, DLG_],
    getScoreCardData: [getScoreCardData, DLG_], getDoerAssignedTasks: [getDoerAssignedTasks, DLG_],
    getDoerListData: [getDoerListData, DLG_], addNewDoer: [addNewDoer, DLG_], updateDoer: [updateDoer, DLG_],
    deleteDoer: [deleteDoer, DLG_],

    getChecklistData: [getChecklistData, CHK_], addNewTask: [addNewTask, CHK_], updateTaskCompletion: [updateTaskCompletion, CHK_],
    uploadTaskProof: [uploadTaskProof, CHK_], addMDRemarkChecklist: [addMDRemarkChecklist, CHK_],
    addEARemarkChecklist: [addEARemarkChecklist, CHK_], addBulkMDRemarks: [addBulkMDRemarks, CHK_],
    addBulkEARemarks: [addBulkEARemarks, CHK_], markTaskAsNonFunctional: [markTaskAsNonFunctional, CHK_],
    deleteTaskByDoerAndTaskName: [deleteTaskByDoerAndTaskName, CHK_],
    updateTaskByDoerAndTaskName: [updateTaskByDoerAndTaskName, CHK_],
    reassignChecklistTaskLog: [reassignChecklistTaskLog, CHK_],
    importChecklistTasksFromMasterSheet: [importChecklistTasksFromMasterSheet, CHK_],

    raiseHelpTicket: [raiseHelpTicket, HLP_], getMyHelpTickets: [getMyHelpTickets, HLP_], routeHelpTicket: [routeHelpTicket, HLP_],
    advanceTicketStage: [advanceTicketStage, HLP_], updateHelpTicketProgress: [updateHelpTicketProgress, HLP_],
    closeHelpTicket: [closeHelpTicket, HLP_], reopenHelpTicket: [reopenHelpTicket, HLP_], deleteHelpTicket: [deleteHelpTicket, HLP_],
    getTicketStepDetails: [getTicketStepDetails, HLP_], saveStepRemark: [saveStepRemark, HLP_],
    getStepFormFields: [getStepFormFields, HLP_], getTicketFlowConfig: [getTicketFlowConfig, HLP_],
    getAllTicketFlows: [getAllTicketFlows, HLP_], getHelpTicketCategories: [getHelpTicketCategories, HLP_],
    getMyHelpTicketLink: [getMyHelpTicketLink, HLP_],

    getDoerNames: [getDoerNames, ANY_], getDoerList: [getDoerList, ANY_], getTabHtml: [getTabHtml, ANY_]
  };
}

/** The only door from a page to the server. */
function api(token, name, args) {
  const claims = readToken_(token);
  if (!claims) throw new Error('SESSION_EXPIRED');
  const map = apiMap_();
  if (!Object.prototype.hasOwnProperty.call(map, name)) throw new Error('Unknown request.');
  args = args || [];
  let systems = map[name][1];
  if (name === 'getTabHtml') systems = [tabSystem_(args[0])];
  const system = systems.filter(function (s) { return claims.a[s]; })[0];
  if (!system) throw new Error('You do not have access to this.');

  REQUEST_USER_ = sessionUser_(claims, claims.a[system]);
  try { return map[name][0].apply(null, args); }
  finally { REQUEST_USER_ = null; }
}

function tabSystem_(tab) {
  return tab === 'Checklist' ? 'CHECKLIST' : (tab === 'HelpTicket' ? 'HELP_TICKET' : 'DELEGATION');
}

function requireLogin_() {
  if (!REQUEST_USER_) throw new Error('SESSION_EXPIRED');
  return REQUEST_USER_;
}

function getUserSession() { return REQUEST_USER_; }

function sessionUser_(claims, level) {
  return {
    email: claims.email, name: claims.name, role: ROLE_TEXT[level], accessLevel: level,
    helpTicketLink: ''
  };
}

/* ── signed token ── */
function appSecret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('APP_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('APP_SECRET', s); }
  return s;
}
function sign_(text) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(text, appSecret_())); }

function makeToken_(claims) {
  claims.exp = Date.now() + TOKEN_HOURS * 60 * 60 * 1000;
  const body = Utilities.base64EncodeWebSafe(JSON.stringify(claims), Utilities.Charset.UTF_8);
  return body + '.' + sign_(body);
}
function readToken_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) return null;
  const claims = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));
  return claims.exp > Date.now() ? claims : null;
}

/* ── Control Center ── */
function hubRequest_(body) {
  return { url: HUB_API_URL, method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true };
}
function hubAnswer_(res) {
  if (res.getResponseCode() !== 200) throw new Error('Control Center is not reachable (' + res.getResponseCode() + ').');
  return JSON.parse(res.getContentText());
}

/** Run ONCE from the editor to allow this project to call the Control Center. */
function authorizeHub() {
  Logger.log(UrlFetchApp.fetch(HUB_API_URL, { method: 'post', contentType: 'application/json', payload: '{"action":"ping"}' }).getContentText());
  Logger.log('Doers found in the Control Center: ' + (doerTable_().length - 1));
}

/**
 * The doers: every ACTIVE Control Center user who has a role in Delegation, Checklist or Help Ticket.
 * Returned as rows [Email, Name, Role, Mobile, System, HelpLink, USER_ID] with a heading row first.
 */
let DOERS_CACHE_ = null;
function doerTable_() {
  if (DOERS_CACHE_) return DOERS_CACHE_;
  const book = SpreadsheetApp.openById(CENTRAL_SS_ID);
  const txt = function (v) { return String(v == null ? '' : v).trim(); };
  const up = function (v) { return txt(v).toUpperCase(); };
  const read = function (name) {
    const data = book.getSheetByName(name).getDataRange().getValues(), head = data[0].map(up);
    return data.slice(1).map(function (r) { const o = {}; head.forEach(function (h, i) { o[h] = r[i]; }); return o; });
  };
  const today = new Date();
  const inDate = function (x) {
    if (x.VALID_FROM instanceof Date && today < x.VALID_FROM) return false;
    return !(x.VALID_TO instanceof Date && today.getTime() > x.VALID_TO.getTime() + 86399999);
  };

  const codes = {};
  read('AUTH_ROLES').forEach(function (r) { if (up(r.STATUS) !== 'INACTIVE') codes[txt(r.ROLE_ID)] = up(r.ROLE_CODE); });
  const roles = {};
  read('AUTH_USER_ACCESS').forEach(function (x) {
    const system = up(x.SYSTEM_ID), code = codes[txt(x.ROLE_ID)];
    if (SYSTEM_IDS.indexOf(system) < 0 || !code || (up(x.STATUS) || 'ACTIVE') !== 'ACTIVE' || !inDate(x)) return;
    (roles[txt(x.USER_ID)] = roles[txt(x.USER_ID)] || {})[system] = code;
  });

  const rows = [['Email', 'Name', 'Role', 'Mobile', 'System', 'HelpLink', 'USER_ID']];
  read('AUTH_USERS').forEach(function (u) {
    const id = txt(u.USER_ID), mine = roles[id];
    if (!id || !mine || up(u.STATUS) !== 'ACTIVE') return;
    const code = mine.DELEGATION || mine.CHECKLIST || mine.HELP_TICKET;
    rows.push([txt(u.EMAIL), txt(u.FULL_NAME) || txt(u.USERNAME), ROLE_TEXT[LEVELS[code] || 'DOER'], txt(u.MOBILE), '', '', id]);
  });
  return (DOERS_CACHE_ = rows);
}

/** access = { SYSTEM_ID: level }. Builds the token the page works with. */
function startSession_(hubUser, access) {
  return { ok: true, token: makeToken_({ uid: hubUser.userId, a: access, name: hubUser.fullName, email: hubUser.email || '' }) };
}

/** Opened from the Control Center with ?sso=... for one system. */
function ssoSession_(sso, systemId) {
  const r = hubAnswer_(UrlFetchApp.fetchAll([hubRequest_({ action: 'sso_verify', sso: sso, systemId: systemId })])[0]);
  if (!r.ok) return r;
  const access = {};
  access[systemId] = LEVELS[r.user.roleCode] || 'DOER';
  return startSession_(r.user, access);
}

/** Login screen for the app's own link: Control Center username / email + password. */
function loginWithHub(identifier, password) {
  try {
    const body = { action: 'login', identifier: String(identifier || '').trim(), password: String(password || '') };
    if (!body.identifier || !body.password) return { ok: false, error: 'Enter your username and password.' };
    const answers = UrlFetchApp.fetchAll(SYSTEM_IDS.map(function (id) {
      return hubRequest_(Object.assign({ systemId: id }, body));
    })).map(hubAnswer_);
    const access = {};
    let user = null;
    answers.forEach(function (r, i) {
      if (!r.ok) return;
      user = r.user;
      access[SYSTEM_IDS[i]] = LEVELS[r.user.roleCode] || 'DOER';
    });
    if (!user) return { ok: false, error: answers[0].error };
    return startSession_(user, access);
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/** First call of the page: who am I and what may I open. */
function getMyAccessInfo(token) {
  const c = readToken_(token);
  if (!c) return { loggedIn: false };
  const roles = {};
  Object.keys(c.a).forEach(function (s) { roles[s] = ROLE_TEXT[c.a[s]]; });
  return { loggedIn: true, name: c.name, email: c.email, levels: c.a, roles: roles };
}
