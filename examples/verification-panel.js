function buildVerificationMessage(panel, bannerPath) {
  if (!panel || typeof panel !== 'object' || Array.isArray(panel)) {
    throw new Error('The verification panel must be an object.');
  }
  const description = String(panel?.description ?? '').trim();
  if (description.length > 4_096) {
    throw new Error('The panel description must be at most 4,096 characters.');
  }
  const normalizedBannerPath = String(bannerPath ?? '').trim();
  if (!normalizedBannerPath) throw new Error('The banner path cannot be empty.');
  if (normalizedBannerPath.length > 260) {
    throw new Error('The banner path must be at most 260 characters.');
  }
  if (/[\u0000-\u001f\u007f]/.test(normalizedBannerPath)) {
    throw new Error('The banner path contains invalid characters.');
  }
  const hasUriScheme = /^[a-z][a-z\d+.-]*:/i.test(normalizedBannerPath);
  const isWindowsPath = /^[a-z]:[\\/]/i.test(normalizedBannerPath);
  if (hasUriScheme && !isWindowsPath) {
    throw new Error('The banner must use a local path.');
  }
  if (/^(?:\\\\|\/)/.test(normalizedBannerPath)) {
    throw new Error('The banner cannot use a network path.');
  }
  const bannerSegments = normalizedBannerPath.split(/[\\/]+/);
  if (bannerSegments.includes('..')) {
    throw new Error('The banner path cannot leave the allowed directory.');
  }
  if (bannerSegments.some((segment) => /[. ]$/.test(segment))) {
    throw new Error('Path segments cannot end with a period or space.');
  }
  if (/[*?]/.test(normalizedBannerPath)) {
    throw new Error('The banner path cannot use wildcards.');
  }
  const fileSegments = isWindowsPath ? bannerSegments.slice(1) : bannerSegments;
  if (fileSegments.some((segment) => /[<>:"|]/.test(segment))) {
    throw new Error('The banner path contains invalid characters.');
  }
  if (!/\.png$/i.test(normalizedBannerPath)) {
    throw new Error('The banner must be a PNG file.');
  }
  return {
    embeds: [{ title: 'Verification', description: description || 'Choose an option.' }],
    attachments: [{ path: normalizedBannerPath, name: 'verify-banner.png' }],
  };
}

function buildVerificationEdit(panel, bannerPath) {
  const { embeds, attachments: files } = buildVerificationMessage(panel, bannerPath);
  return { embeds, attachments: [], files };
}

module.exports = { buildVerificationMessage, buildVerificationEdit };
