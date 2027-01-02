<div align="center">

# dsh-ingest

**DSH के लिए एकीकृत PDF/OCR दस्तावेज़ अंतर्ग्रहण लेयर: लोकल-फर्स्ट OCR रूटिंग, Fail-Closed क्लाउड इग्रेस स्वीकृति और 8KB कैश्ड सारांश**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` के लिए निर्मित · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-doc-ingest` · सेवा `perrylinkDocIngest`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **हिन्दी** · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## मुख्य विशेषताएँ

- **लोकल-फर्स्ट, शून्य मौन आउटबाउंड**: डिफ़ॉल्ट `allowCloudEgress: false` पर टेक्स्ट PDF व स्कैन की पहचान कर लोकल पार्सर या लोकल OCR CLI (RapidOCR, Tesseract, MinerU) को प्राथमिकता देता है।
- **क्लाउड OCR/VLM पर Fail-Closed स्वीकृति**: `allowCloudEgress: true` होने पर भी हर क्लाउड कॉल के लिए फ़ाइल नाम, पृष्ठ संख्या, लक्ष्य डोमेन व `dsh-mask` प्री-रिडैक्शन स्थिति दिखाने वाली `ctx.approval` अनिवार्य है।
- **8 KB सारांश + SHA-256 कैश**: पूर्ण निकाला गया पाठ `$DSH_HOME/dsh-ingest/cache/<sha256>/` में सहेजा जाता है और मॉडल को केवल `maxSummaryBytes` (`8192` बाइट्स) तक का सारांश व इंडेक्स पथ मिलता है।
- **पथ सुरक्षा व इमेज मैनिफ़ेस्ट**: `realpath` सीमा सुरक्षा लागू करता है और `doc_extract_images` से एम्बेडेड इमेज सूची निर्यात करता है।

## त्वरित शुरुआत

अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-ingest
```

`doc_probe` से फ़ाइल जाँचें, `doc_list_providers` से इंजन देखें और `doc_ingest` से नियंत्रित अंतर्ग्रहण चलाएँ।

## अंतर्निहित टूल्स

| टूल | उद्देश्य |
| --- | --- |
| `doc_probe` | PDF/इमेज पृष्ठ संख्या, एन्क्रिप्शन, स्कैन पहचान और अनुशंसित प्रदाता जाँचता है। |
| `doc_ingest` | लोकल पार्सर या लोकल OCR CLI से पृष्ठ सीमा निकालता है, पूर्ण पाठ कैश करता है और `<= maxSummaryBytes` सारांश लौटाता है। |
| `doc_list_providers` | उपलब्ध लोकल व क्लाउड OCR/VLM प्रदाताओं और इग्रेस डोमेन की सूची दिखाता है। |
| `doc_extract_images` | दस्तावेज़ की एम्बेडेड इमेज मैनिफ़ेस्ट लोकल कैश डायरेक्टरी में निर्यात करता है। |

## कॉन्फ़िगरेशन

| कुंजी | प्रकार | डिफ़ॉल्ट | विवरण |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | `dsh-ingest` प्लगइन को सक्षम या अक्षम करता है। |
| `allowCloudEgress` | `boolean` | `false` | क्लाउड VLM/OCR प्रदाताओं को कॉल करने की अनुमति देता है (प्रत्येक कॉल पर Fail-Closed स्वीकृति अनिवार्य)। |
| `maxPages` | `number` | `500` | एक अंतर्ग्रहण कार्य में संसाधित किए जाने वाले अधिकतम पृष्ठ। |
| `maxSummaryBytes` | `number` | `8192` | मॉडल को दिए जाने वाले सारांश की अधिकतम बाइट सीमा; पूर्ण पाठ `$DSH_HOME/dsh-ingest/cache/<sha256>/` में कैश होता है। |

विस्तृत विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## इकोसिस्टम और सुरक्षा सीमा

- **Cordis सेवा प्रावधान**: अन्य दस्तावेज़ प्लगइन्स के लिए `perrylinkDocIngest` सेवा उपलब्ध कराता है और क्लाउड कॉल से पहले `dsh-mask` स्थिति दिखाता है।
- **शून्य मौन डेटा बाहर भेजना**: डिफ़ॉल्ट रूप से ऑफ़लाइन; स्वीकृति न मिलने पर ट्रांसमिशन तुरंत Fail-Closed रूप से रुक जाता है।

## विकास और लाइसेंस

```bash
pnpm run check
```

टाइपचेक, बिल्ड, यूनिट टेस्ट, `G1–G8` गेट और 11-भाषा README सिंक जाँच चलाता है। [docs/MARKET-en.md](docs/MARKET-en.md) व [LICENSE](LICENSE) देखें।
