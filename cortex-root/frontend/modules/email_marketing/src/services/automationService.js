import { dynamicApi } from '../../../../src/services/dynamicApi';

export async function saveAutomationFlow(campaignId, steps) {
  try {
    const response = await dynamicApi.create(`/email_marketing/automation_steps`, {
      campaign_id: campaignId,
      steps: steps
    });
    return response.data;
  } catch (error) {
    console.error('Error saving automation flow:', error);
    throw new Error('Failed to save automation flow');
  }
}

export async function getAutomationFlow(campaignId) {
  try {
    const response = await dynamicApi.get(`/email_marketing/automation_steps/${campaignId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching automation flow:', error);
    throw new Error('Failed to fetch automation flow');
  }
}

export async function deleteAutomationStep(stepId) {
  try {
    const response = await dynamicApi.delete(`/email_marketing/campaign_automation`, stepId);
    return response.data;
  } catch (error) {
    console.error('Error deleting automation step:', error);
    throw new Error('Failed to delete automation step');
  }
}

export async function updateAutomationStep(stepId, stepData) {
  try {
    const response = await dynamicApi.update(`/email_marketing/campaign_automation`, stepId, stepData);
    return response.data;
  } catch (error) {
    console.error('Error updating automation step:', error);
    throw new Error('Failed to update automation step');
  }
}

export async function getAutomationStatistics(campaignId) {
  try {
    const response = await dynamicApi.get(`/email_marketing/automation_steps/${campaignId}/statistics`);
    return response.data;
  } catch (error) {
    console.error('Error fetching automation statistics:', error);
    // Return default statistics on error
    return {
      total_steps: 0,
      active_subscribers: 0,
      emails_sent: 0,
      conversion_rate: 0
    };
  }
} 