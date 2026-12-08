export type ExportLanguage =
  | 'javascript'
  | 'python'
  | 'php'
  | 'golang'
  | 'java'
  | 'csharp'
  | 'rust'
  | 'dart'
  | 'ruby'
  | 'bash';

export type ExportAction = 'match' | 'findAll' | 'replace' | 'extractGroups';

export function generateCodeSnippet(
  language: ExportLanguage,
  action: ExportAction,
  pattern: string,
  flags: string,
  sampleText: string,
  replacementStr = 'REPLACED'
): string {
  // Normalize string escaping for raw string literals
  const escapedPatternForDoubleQuotes = pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const safeSample = (sampleText || 'sample text to test').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
  const hasGlobal = flags.includes('g');
  const hasIgnoreCase = flags.includes('i');
  const hasMultiline = flags.includes('m');

  switch (language) {
    case 'javascript': {
      if (action === 'match') {
        return `// JavaScript / TypeScript: Validasi Kecocokan (Boolean)
const regex = /${pattern}/${flags};
const text = "${safeSample}";

const isMatch = regex.test(text);
console.log("Kecocokan ditemukan?", isMatch);`;
      }
      if (action === 'findAll') {
        return `// JavaScript / TypeScript: Ambil Semua Kecocokan (matchAll)
const regex = /${pattern}/${hasGlobal ? flags : flags + 'g'};
const text = "${safeSample}";

const matches = [...text.matchAll(regex)];
for (const match of matches) {
  console.log("Ditemukan:", match[0], "di indeks:", match.index);
}`;
      }
      if (action === 'replace') {
        return `// JavaScript / TypeScript: Substitusi String (replace)
const regex = /${pattern}/${flags};
const text = "${safeSample}";
const replacement = "${replacementStr}";

const result = text.replace(regex, replacement);
console.log("Hasil pergantian:", result);`;
      }
      return `// JavaScript / TypeScript: Ekstraksi Grup Tangkapan
const regex = /${pattern}/${flags};
const text = "${safeSample}";

const match = regex.exec(text);
if (match) {
  console.log("Full match:", match[0]);
  // Akses grup $1, $2 atau named groups
  console.log("Group 1:", match[1]);
  if (match.groups) {
    console.log("Named groups:", match.groups);
  }
}`;
    }

    case 'python': {
      const pyFlags: string[] = [];
      if (hasIgnoreCase) pyFlags.push('re.IGNORECASE');
      if (hasMultiline) pyFlags.push('re.MULTILINE');
      if (flags.includes('s')) pyFlags.push('re.DOTALL');
      const flagArg = pyFlags.length > 0 ? `, ${pyFlags.join(' | ')}` : '';

      if (action === 'match') {
        return `# Python 3: Validasi Kecocokan
import re

pattern = r"${pattern}"
text = "${safeSample}"

match = re.search(pattern, text${flagArg})
if match:
    print("Kecocokan ditemukan:", match.group(0))
else:
    print("Tidak cocok")`;
      }
      if (action === 'findAll') {
        return `# Python 3: Ambil Semua Hasil (findall / finditer)
import re

pattern = r"${pattern}"
text = "${safeSample}"

for match in re.finditer(pattern, text${flagArg}):
    print(f"Kecocokan: '{match.group()}' di rentang {match.span()}")`;
      }
      if (action === 'replace') {
        return `# Python 3: Ganti Teks (re.sub)
import re

pattern = r"${pattern}"
text = "${safeSample}"
replacement = "${replacementStr}"

result = re.sub(pattern, replacement, text${flagArg})
print("Hasil pergantian:", result)`;
      }
      return `# Python 3: Ekstraksi Grup Tangkapan
import re

pattern = r"${pattern}"
text = "${safeSample}"

match = re.search(pattern, text${flagArg})
if match:
    print("Grup index:", match.groups())
    print("Grup bernama (dict):", match.groupdict())`;
    }

    case 'php': {
      const phpDelimiter = `/${pattern.replace(/\//g, '\\/')}/${flags}`;
      if (action === 'match') {
        return `<?php
// PHP: Validasi ekspresi reguler
$pattern = '${phpDelimiter}';
$text = "${safeSample}";

if (preg_match($pattern, $text, $matches)) {
    echo "Kecocokan ditemukan: " . $matches[0] . "\\n";
} else {
    echo "Tidak cocok\\n";
}`;
      }
      if (action === 'findAll') {
        return `<?php
// PHP: Ambil semua kecocokan (preg_match_all)
$pattern = '${phpDelimiter}';
$text = "${safeSample}";

preg_match_all($pattern, $text, $matches, PREG_SET_ORDER);
foreach ($matches as $match) {
    echo "Ditemukan: " . $match[0] . "\\n";
}`;
      }
      if (action === 'replace') {
        return `<?php
// PHP: Substitusi teks (preg_replace)
$pattern = '${phpDelimiter}';
$text = "${safeSample}";
$replacement = "${replacementStr}";

$result = preg_replace($pattern, $replacement, $text);
echo "Hasil: " . $result . "\\n";`;
      }
      return `<?php
// PHP: Ekstraksi grup tangkapan
$pattern = '${phpDelimiter}';
$text = "${safeSample}";

if (preg_match($pattern, $text, $matches)) {
    print_r($matches);
}`;
    }

    case 'golang': {
      let goPattern = pattern;
      if (hasIgnoreCase) goPattern = `(?i)` + goPattern;
      if (hasMultiline) goPattern = `(?m)` + goPattern;
      if (flags.includes('s')) goPattern = `(?s)` + goPattern;

      if (action === 'match') {
        return `package main

import (
	"fmt"
	"regexp"
)

func main() {
	pattern := \`${goPattern}\`
	text := \`${safeSample}\`

	re := regexp.MustCompile(pattern)
	matched := re.MatchString(text)
	fmt.Println("Kecocokan ditemukan?", matched)
}`;
      }
      if (action === 'findAll') {
        return `package main

import (
	"fmt"
	"regexp"
)

func main() {
	pattern := \`${goPattern}\`
	text := \`${safeSample}\`

	re := regexp.MustCompile(pattern)
	matches := re.FindAllString(text, -1)
	for i, m := range matches {
		fmt.Printf("Match #%d: %s\\n", i+1, m)
	}
}`;
      }
      if (action === 'replace') {
        return `package main

import (
	"fmt"
	"regexp"
)

func main() {
	pattern := \`${goPattern}\`
	text := \`${safeSample}\`
	replacement := "${replacementStr}"

	re := regexp.MustCompile(pattern)
	result := re.ReplaceAllString(text, replacement)
	fmt.Println("Hasil pergantian:", result)
}`;
      }
      return `package main

import (
	"fmt"
	"regexp"
)

func main() {
	pattern := \`${goPattern}\`
	text := \`${safeSample}\`

	re := regexp.MustCompile(pattern)
	submatches := re.FindStringSubmatch(text)
	if len(submatches) > 0 {
		fmt.Println("Full match:", submatches[0])
		for i := 1; i < len(submatches); i++ {
			fmt.Printf("Group #%d: %s\\n", i, submatches[i])
		}
	}
}`;
    }

    case 'java': {
      const javaPattern = pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const javaFlags: string[] = [];
      if (hasIgnoreCase) javaFlags.push('Pattern.CASE_INSENSITIVE');
      if (hasMultiline) javaFlags.push('Pattern.MULTILINE');
      if (flags.includes('s')) javaFlags.push('Pattern.DOTALL');
      const flagArg = javaFlags.length > 0 ? `, ${javaFlags.join(' | ')}` : '';

      return `import java.util.regex.Pattern;
import java.util.regex.Matcher;

public class RegexExample {
    public static void main(String[] args) {
        String regex = "${javaPattern}";
        String text = "${safeSample}";

        Pattern pattern = Pattern.compile(regex${flagArg});
        Matcher matcher = pattern.matcher(text);

        while (matcher.find()) {
            System.out.println("Kecocokan: " + matcher.group() + " di indeks " + matcher.start());
        }
    }
}`;
    }

    case 'csharp': {
      const csFlags: string[] = [];
      if (hasIgnoreCase) csFlags.push('RegexOptions.IgnoreCase');
      if (hasMultiline) csFlags.push('RegexOptions.Multiline');
      if (flags.includes('s')) csFlags.push('RegexOptions.Singleline');
      const optArg = csFlags.length > 0 ? `, ${csFlags.join(' | ')}` : '';

      return `using System;
using System.Text.RegularExpressions;

class Program {
    static void Main() {
        string pattern = @"${pattern.replace(/"/g, '""')}";
        string text = @"${sampleText}";

        MatchCollection matches = Regex.Matches(text, pattern${optArg});
        foreach (Match match in matches) {
            Console.WriteLine($"Match: {match.Value} (Index: {match.Index})");
        }
    }
}`;
    }

    case 'rust': {
      let rPattern = pattern;
      if (hasIgnoreCase) rPattern = `(?i)` + rPattern;
      if (hasMultiline) rPattern = `(?m)` + rPattern;
      if (flags.includes('s')) rPattern = `(?s)` + rPattern;

      return `use regex::Regex;

fn main() {
    let re = Regex::new(r"${rPattern}").unwrap();
    let text = "${safeSample}";

    for cap in re.captures_iter(text) {
        println!("Match: {}", &cap[0]);
    }
}`;
    }

    case 'dart': {
      const dartCase = hasIgnoreCase ? 'caseSensitive: false, ' : '';
      const dartMulti = hasMultiline ? 'multiLine: true, ' : '';
      return `void main() {
  final regex = RegExp(r'${pattern}', ${dartCase}${dartMulti});
  final text = '${safeSample}';

  final matches = regex.allMatches(text);
  for (final m in matches) {
    print('Match: \${m.group(0)}');
  }
}`;
    }

    case 'ruby': {
      let rubyFlags = '';
      if (hasIgnoreCase) rubyFlags += 'i';
      if (hasMultiline) rubyFlags += 'm';

      return `pattern = /${pattern}/${rubyFlags}
text = "${safeSample}"

text.scan(pattern) do |match|
  puts "Kecocokan: #{match}"
end`;
    }

    case 'bash': {
      return `#!/usr/bin/env bash
# Eksekusi regex menggunakan GNU Grep (PCRE)
PATTERN='${pattern}'
TEXT='${sampleText}'

echo "$TEXT" | grep -P --color=always "$PATTERN"`;
    }

    default:
      return `/${pattern}/${flags}`;
  }
}
