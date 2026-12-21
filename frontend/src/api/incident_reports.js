import { Cookie } from "../utils/cookies";
import { deleteRequest, getRequest, patchRequest, putRequest } from "../utils/requests";

export async function getIncidentReports(params) {
    const access = Cookie.get("access");
    const response = await getRequest(`reports/?${new URLSearchParams(params).toString()}`, access);
    return response;
}

export async function updateIncidentReportsStatus(reportId, status,) {
    const access = Cookie.get("access");
    const response = await patchRequest(`reports/${reportId}/`, {status: status} ,access);
    return response;
}

export async function updateIncidentReportsSeverity(reportId, severity) {
    const access = Cookie.get("access");
    const response = await patchRequest(`reports/${reportId}/`, { severity }, access);
    return response;
}

export async function updateIncidentReportsVerdict(reportId, verdict) {
    const access = Cookie.get("access");
    const response = await patchRequest(`reports/${reportId}/`, { verdict }, access);
    return response;
}

export async function updateIncidentReportsResolution(reportId, resolution) {
    const access = Cookie.get("access");
    const response = await patchRequest(`reports/${reportId}/`, { resolution }, access);
    return response;
}

export async function getArchives(params) {
    const access = Cookie.get("access");
    const response = await getRequest(`admin/archives/?${new URLSearchParams(params).toString()}`, access);
    return response;
}

export async function getUserReports(userId, params) {
    const access = Cookie.get("access");
    const response = await getRequest(`reports/user/${userId}/?${new URLSearchParams(params).toString()}`, access);
    return response;
}

export async function getUserBookings(userId, params) {
    const access = Cookie.get("access");
    const response = await getRequest(`booking/history/${userId}/?${new URLSearchParams(params).toString()}`, access);
    return response;
}