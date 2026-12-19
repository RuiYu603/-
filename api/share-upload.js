const { handleUpload } = require('@vercel/blob/client');

module.exports = async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const result = await handleUpload({
      body: request.body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith('shares/') || !pathname.endsWith('.html')) {
          throw new Error('Only Christmas share pages can be uploaded.');
        }
        return {
          allowedContentTypes: ['text/html'],
          maximumSizeInBytes: 25 * 1024 * 1024,
          addRandomSuffix: true
        };
      },
      onUploadCompleted: async () => {}
    });
    return response.status(200).json(result);
  } catch (error) {
    return response.status(400).json({ error: error.message || 'Upload authorization failed' });
  }
};
