//! Content-based file format detection.
//!
//! ConvertX never trusts a file extension on its own. [`detect_from_bytes`]
//! inspects the leading "magic" bytes of a file; the extension is only used as
//! a fallback when the content is not recognized, and a mismatch between the
//! two is reported to the user.

use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Number of leading bytes [`detect_from_bytes`] needs to make a decision.
pub const SNIFF_LEN: usize = 64;

/// Broad media category, used to suggest compatible tools.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, TS)]
#[serde(rename_all = "camelCase")]
#[ts(export)]
pub enum MediaKind {
    Image,
    Video,
    Audio,
    Document,
    Unknown,
}

/// A concrete container or file format ConvertX knows how to recognize.
///
/// Recognizing a format does **not** imply it can be decoded or encoded; that
/// is the job of the per-module capability registries added in later phases.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, TS)]
#[serde(rename_all = "lowercase")]
#[ts(export)]
pub enum FileFormat {
    // Images
    Jpeg,
    Png,
    Webp,
    Avif,
    Gif,
    Bmp,
    Tiff,
    Ico,
    Heic,
    // Video containers
    Mp4,
    Mov,
    M4v,
    Webm,
    Mkv,
    Avi,
    Mpeg,
    // Audio
    Mp3,
    Wav,
    Flac,
    Aac,
    M4a,
    Ogg,
    Opus,
    Aiff,
    // Documents
    Pdf,
}

impl FileFormat {
    pub const fn media_kind(self) -> MediaKind {
        use FileFormat::*;
        match self {
            Jpeg | Png | Webp | Avif | Gif | Bmp | Tiff | Ico | Heic => MediaKind::Image,
            Mp4 | Mov | M4v | Webm | Mkv | Avi | Mpeg => MediaKind::Video,
            Mp3 | Wav | Flac | Aac | M4a | Ogg | Opus | Aiff => MediaKind::Audio,
            Pdf => MediaKind::Document,
        }
    }

    pub const fn mime_type(self) -> &'static str {
        use FileFormat::*;
        match self {
            Jpeg => "image/jpeg",
            Png => "image/png",
            Webp => "image/webp",
            Avif => "image/avif",
            Gif => "image/gif",
            Bmp => "image/bmp",
            Tiff => "image/tiff",
            Ico => "image/vnd.microsoft.icon",
            Heic => "image/heic",
            Mp4 => "video/mp4",
            Mov => "video/quicktime",
            M4v => "video/x-m4v",
            Webm => "video/webm",
            Mkv => "video/x-matroska",
            Avi => "video/x-msvideo",
            Mpeg => "video/mpeg",
            Mp3 => "audio/mpeg",
            Wav => "audio/wav",
            Flac => "audio/flac",
            Aac => "audio/aac",
            M4a => "audio/mp4",
            Ogg => "audio/ogg",
            Opus => "audio/opus",
            Aiff => "audio/aiff",
            Pdf => "application/pdf",
        }
    }

    /// Resolves a lowercase or mixed-case extension (without the dot).
    pub fn from_extension(ext: &str) -> Option<Self> {
        use FileFormat::*;
        let format = match ext.to_ascii_lowercase().as_str() {
            "jpg" | "jpeg" | "jpe" | "jfif" => Jpeg,
            "png" => Png,
            "webp" => Webp,
            "avif" => Avif,
            "gif" => Gif,
            "bmp" | "dib" => Bmp,
            "tif" | "tiff" => Tiff,
            "ico" => Ico,
            "heic" | "heif" => Heic,
            "mp4" => Mp4,
            "mov" | "qt" => Mov,
            "m4v" => M4v,
            "webm" => Webm,
            "mkv" => Mkv,
            "avi" => Avi,
            "mpg" | "mpeg" | "vob" => Mpeg,
            "mp3" => Mp3,
            "wav" | "wave" => Wav,
            "flac" => Flac,
            "aac" => Aac,
            "m4a" => M4a,
            "ogg" | "oga" => Ogg,
            "opus" => Opus,
            "aif" | "aiff" | "aifc" => Aiff,
            "pdf" => Pdf,
            _ => return None,
        };
        Some(format)
    }

    /// Whether `ext` is a conventional extension for this format. Used to
    /// decide if the extension disagrees with the detected content.
    pub fn matches_extension(self, ext: &str) -> bool {
        match Self::from_extension(ext) {
            Some(f) if f == self => true,
            // Container families where the extension is a matter of convention.
            Some(f) => matches!(
                (self, f),
                (Self::Mp4, Self::M4v | Self::M4a | Self::Mov)
                    | (Self::M4v | Self::M4a | Self::Mov, Self::Mp4)
                    | (Self::Webm, Self::Mkv)
                    | (Self::Mkv, Self::Webm)
                    | (Self::Ogg, Self::Opus)
                    | (Self::Opus, Self::Ogg)
                    | (Self::Heic, Self::Avif)
            ),
            None => false,
        }
    }
}

/// Inspects up to [`SNIFF_LEN`] leading bytes and returns the format, if known.
pub fn detect_from_bytes(bytes: &[u8]) -> Option<FileFormat> {
    use FileFormat::*;
    let b = bytes;
    let starts = |sig: &[u8]| b.starts_with(sig);
    let at = |offset: usize, sig: &[u8]| b.get(offset..offset + sig.len()) == Some(sig);

    if starts(&[0xFF, 0xD8, 0xFF]) {
        return Some(Jpeg);
    }
    if starts(b"\x89PNG\r\n\x1a\n") {
        return Some(Png);
    }
    if starts(b"GIF87a") || starts(b"GIF89a") {
        return Some(Gif);
    }
    if starts(b"%PDF-") {
        return Some(Pdf);
    }
    if starts(b"RIFF") {
        return match b.get(8..12) {
            Some(b"WEBP") => Some(Webp),
            Some(b"WAVE") => Some(Wav),
            Some(b"AVI ") => Some(Avi),
            _ => None,
        };
    }
    if starts(b"FORM") && (at(8, b"AIFF") || at(8, b"AIFC")) {
        return Some(Aiff);
    }
    if at(4, b"ftyp") {
        return detect_iso_bmff(b);
    }
    if starts(b"II*\0") || starts(b"MM\0*") {
        return Some(Tiff);
    }
    if starts(b"BM") && b.len() >= 14 {
        return Some(Bmp);
    }
    if starts(&[0x00, 0x00, 0x01, 0x00]) && b.len() >= 6 && b[4..6] != [0, 0] {
        return Some(Ico);
    }
    if starts(&[0x1A, 0x45, 0xDF, 0xA3]) {
        // EBML header: the DocType string distinguishes WebM from Matroska.
        let head = &b[..b.len().min(SNIFF_LEN)];
        return Some(if contains(head, b"webm") { Webm } else { Mkv });
    }
    if starts(b"OggS") {
        return Some(if at(28, b"OpusHead") { Opus } else { Ogg });
    }
    if starts(b"fLaC") {
        return Some(Flac);
    }
    if starts(&[0x00, 0x00, 0x01, 0xBA]) || starts(&[0x00, 0x00, 0x01, 0xB3]) {
        return Some(Mpeg);
    }
    if starts(b"ID3") {
        return Some(Mp3);
    }
    if b.len() >= 2 && b[0] == 0xFF {
        // ADTS AAC: 12-bit sync word, layer bits must be 00.
        if b[1] & 0xF6 == 0xF0 {
            return Some(Aac);
        }
        // MPEG audio frame sync: 11 set bits, layer bits must not be 00.
        if b[1] & 0xE0 == 0xE0 && b[1] & 0x06 != 0 {
            return Some(Mp3);
        }
    }
    None
}

/// Distinguishes the ISO base media file family (MP4/MOV/HEIF/AVIF/M4A) by the
/// major brand and, for generic image brands, the compatible brand list.
fn detect_iso_bmff(b: &[u8]) -> Option<FileFormat> {
    use FileFormat::*;
    let major = b.get(8..12)?;
    // Compatible brands follow the 4-byte minor version, bounded by the box size.
    let box_size = b
        .get(0..4)
        .map(|s| u32::from_be_bytes([s[0], s[1], s[2], s[3]]) as usize)
        .unwrap_or(0)
        .min(b.len());
    let compatible = b.get(16..box_size.max(16)).unwrap_or(&[]);
    let has_brand = |brand: &[u8]| compatible.as_chunks::<4>().0.iter().any(|c| c == brand);

    Some(match major {
        b"avif" | b"avis" => Avif,
        b"heic" | b"heix" | b"heim" | b"heis" | b"hevc" | b"hevx" => Heic,
        b"mif1" | b"msf1" => {
            if has_brand(b"avif") {
                Avif
            } else {
                Heic
            }
        }
        b"qt  " => Mov,
        b"M4A " | b"M4B " | b"M4P " => M4a,
        b"M4V " | b"M4VH" | b"M4VP" => M4v,
        _ => Mp4,
    })
}

fn contains(haystack: &[u8], needle: &[u8]) -> bool {
    haystack.windows(needle.len()).any(|w| w == needle)
}

#[cfg(test)]
mod tests {
    use super::*;
    use FileFormat::*;

    fn ftyp(major: &[u8; 4], compatible: &[&[u8; 4]]) -> Vec<u8> {
        let size = 16 + 4 * compatible.len();
        let mut v = (size as u32).to_be_bytes().to_vec();
        v.extend_from_slice(b"ftyp");
        v.extend_from_slice(major);
        v.extend_from_slice(&[0, 0, 0, 0]);
        for c in compatible {
            v.extend_from_slice(*c);
        }
        v
    }

    #[test]
    fn detects_common_image_signatures() {
        assert_eq!(detect_from_bytes(&[0xFF, 0xD8, 0xFF, 0xE0]), Some(Jpeg));
        assert_eq!(detect_from_bytes(b"\x89PNG\r\n\x1a\n\0\0"), Some(Png));
        assert_eq!(detect_from_bytes(b"GIF89a...."), Some(Gif));
        assert_eq!(detect_from_bytes(b"RIFF\0\0\0\0WEBPVP8 "), Some(Webp));
        assert_eq!(detect_from_bytes(b"II*\0\x08\0\0\0"), Some(Tiff));
        assert_eq!(detect_from_bytes(b"MM\0*\0\0\0\x08"), Some(Tiff));
        assert_eq!(
            detect_from_bytes(b"BM\0\0\0\0\0\0\0\0\x36\0\0\0"),
            Some(Bmp)
        );
        assert_eq!(detect_from_bytes(&[0, 0, 1, 0, 1, 0, 16, 16]), Some(Ico));
    }

    #[test]
    fn distinguishes_iso_bmff_brands() {
        assert_eq!(detect_from_bytes(&ftyp(b"avif", &[b"mif1"])), Some(Avif));
        assert_eq!(detect_from_bytes(&ftyp(b"mif1", &[b"avif"])), Some(Avif));
        assert_eq!(detect_from_bytes(&ftyp(b"mif1", &[b"heic"])), Some(Heic));
        assert_eq!(detect_from_bytes(&ftyp(b"heic", &[])), Some(Heic));
        assert_eq!(detect_from_bytes(&ftyp(b"qt  ", &[])), Some(Mov));
        assert_eq!(detect_from_bytes(&ftyp(b"M4A ", &[b"isom"])), Some(M4a));
        assert_eq!(detect_from_bytes(&ftyp(b"isom", &[b"avc1"])), Some(Mp4));
    }

    #[test]
    fn detects_audio_and_containers() {
        assert_eq!(detect_from_bytes(b"RIFF\0\0\0\0WAVEfmt "), Some(Wav));
        assert_eq!(detect_from_bytes(b"RIFF\0\0\0\0AVI LIST"), Some(Avi));
        assert_eq!(detect_from_bytes(b"FORM\0\0\0\0AIFFCOMM"), Some(Aiff));
        assert_eq!(detect_from_bytes(b"fLaC\0\0\0\x22"), Some(Flac));
        assert_eq!(detect_from_bytes(b"ID3\x04\0\0\0\0"), Some(Mp3));
        assert_eq!(detect_from_bytes(&[0xFF, 0xFB, 0x90, 0x64]), Some(Mp3));
        assert_eq!(detect_from_bytes(&[0xFF, 0xF1, 0x50, 0x80]), Some(Aac));
        assert_eq!(detect_from_bytes(&[0, 0, 1, 0xBA, 0x44]), Some(Mpeg));
        assert_eq!(detect_from_bytes(b"%PDF-1.7\n"), Some(Pdf));

        let mut ogg_opus = b"OggS".to_vec();
        ogg_opus.resize(28, 0);
        ogg_opus.extend_from_slice(b"OpusHead");
        assert_eq!(detect_from_bytes(&ogg_opus), Some(Opus));
        assert_eq!(detect_from_bytes(b"OggS\0\x02\0\0"), Some(Ogg));

        let mut webm = vec![0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x82, 0x84];
        webm.extend_from_slice(b"webm");
        assert_eq!(detect_from_bytes(&webm), Some(Webm));
        let mut mkv = vec![0x1A, 0x45, 0xDF, 0xA3, 0x9F, 0x42, 0x82, 0x88];
        mkv.extend_from_slice(b"matroska");
        assert_eq!(detect_from_bytes(&mkv), Some(Mkv));
    }

    #[test]
    fn rejects_unknown_and_truncated_input() {
        assert_eq!(detect_from_bytes(b""), None);
        assert_eq!(detect_from_bytes(b"hello world"), None);
        assert_eq!(detect_from_bytes(b"RIFF\0\0\0\0XXXX"), None);
        assert_eq!(detect_from_bytes(b"BM"), None);
        assert_eq!(detect_from_bytes(&[0xFF]), None);
    }

    #[test]
    fn extension_lookup_is_case_insensitive() {
        assert_eq!(FileFormat::from_extension("JPG"), Some(Jpeg));
        assert_eq!(FileFormat::from_extension("Heif"), Some(Heic));
        assert_eq!(FileFormat::from_extension("exe"), None);
    }

    #[test]
    fn container_family_extensions_are_not_mismatches() {
        assert!(Mp4.matches_extension("m4v"));
        assert!(Webm.matches_extension("mkv"));
        assert!(Png.matches_extension("PNG"));
        assert!(!Png.matches_extension("jpg"));
    }
}
