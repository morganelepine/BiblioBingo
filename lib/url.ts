// Google Books (and some other third-party APIs) return image URLs over
// plain http://. Android/iOS release builds block cleartext HTTP by
// default (unlike debug builds), so those images silently fail to load
// in production. Google serves the same assets over https.
export function toHttps(url: string | undefined): string | undefined {
    return url?.replace(/^http:\/\//, "https://");
}
