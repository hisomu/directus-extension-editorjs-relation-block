# Third-party notices

## Directus-derived source

These extension files contain code copied from or adapted from Directus `app/`
at commit `9be6b4afdce157189b6f2fc2777269ea3a5f56b3`. The corresponding source
paths are:

- `src/core-clones/composables/types/relations.ts` from
  [`app/src/composables/use-relation-m2m.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/composables/use-relation-m2m.ts)
- `src/core-clones/composables/use-relation-m2a.ts` from
  [`app/src/composables/use-relation-m2a.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/composables/use-relation-m2a.ts)
- `src/core-clones/composables/use-relation-multiple.ts` from
  [`app/src/composables/use-relation-multiple.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/composables/use-relation-multiple.ts)
- `src/core-clones/types/collections.ts` from
  [`app/src/types/collections.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/types/collections.ts)
- `src/core-clones/utils/fetch-all.ts` from
  [`app/src/utils/fetch-all.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/utils/fetch-all.ts)
- `src/core-clones/utils/unexpected-error.ts` from
  [`app/src/utils/unexpected-error.ts`](https://github.com/directus/directus/blob/9be6b4afdce157189b6f2fc2777269ea3a5f56b3/app/src/utils/unexpected-error.ts)

At this pinned commit, `app/package.json` identifies `@directus/app@12.2.3`
as `BUSL-1.1`. Its `app/license` contains the BSL-1.1 terms and Additional Use
Grant preserved in `LICENSE`.

The extension source tree includes these Directus-derived files. The package's
compiled `dist/index.js` contains the runtime portions used by the extension.
Directus licenses its derived code under the BSL-1.1 terms and Additional Use
Grant in `LICENSE`. Original extension code has a separate BSL-1.1 grant from
Mike Pollard in `LICENSE`.

## Bundled JavaScript packages

`dist/index.js` leaves `@directus/extensions-sdk`, `vue`, and `vue-i18n` as
external imports. They are not bundled here. `@directus/extensions-sdk@11.0.10`
declares MIT and includes its own MIT license, separate from the Directus app
license.

The following installed package artifacts contribute inlined code to
`dist/index.js`.

### MIT-licensed components

- `@directus/utils@11.0.11` and `@directus/system-data@1.1.1`.
  Copyright 2024 Monospace, Inc.
- `@codexteam/ajax@4.2.0`.
  Copyright (c) 2018-2020 Taly Guryn.
- `@codexteam/icons@0.3.3`.
  Copyright (c) 2022 CodeX.
- `@codexteam/icons@0.0.2`, `@codexteam/icons@0.0.4`,
  `@codexteam/icons@0.0.5`, and `@codexteam/icons@0.0.6`.
  These package manifests declare MIT and contain no separate copyright line.
- `@editorjs/attaches@1.3.2`.
  Copyright (c) 2019 Editor.js.
- `@editorjs/checklist@1.6.0`.
  Copyright (c) 2019 CodeX.
- `@editorjs/code@2.9.3`.
  Copyright (c) 2018 CodeX.
- `@editorjs/delimiter@1.4.2`.
  Copyright (c) 2018 CodeX.
- `@editorjs/embed@2.7.6`.
  Copyright (c) 2018 CodeX.
- `@editorjs/header@2.8.8`.
  Copyright (c) 2018 CodeX.
- `@editorjs/image@2.10.3`.
  Copyright (c) 2020 СodeX.
- `@editorjs/nested-list@1.4.3`.
  Copyright (c) 2022 CodeX.
- `@editorjs/paragraph@2.11.7`.
  Copyright (c) 2018 CodeX.
- `@editorjs/quote@2.7.6`.
  Copyright (c) 2018 CodeX.
- `@editorjs/raw@2.5.1`.
  Copyright (c) 2018 CodeX.
- `@editorjs/table@2.4.6`.
  Copyright (c) 2022 CodeX.
- `@editorjs/underline@1.2.1`.
  Its package manifest declares MIT and names `fajardm` as author. The package
  contains no separate copyright line or license file.
- `@itech-indrustries/editorjs-strikethrough@1.0.0`.
  Copyright (c) 2018 CodeX.
- `editorjs-toggle-block@0.3.16`.
  Copyright (c) 2022 kommitters Open Source.
- `uuid@9.0.1` and `uuid@14.0.0`.
  Copyright (c) 2010-2020 Robert Kieffer and other contributors.
- `@editorjs/dom@0.0.5` and `@editorjs/helpers@0.0.4`.
  Their package manifests declare MIT and contain no separate copyright line.
- CodeX.Tooltips v1.0.5, embedded in Editor.js. Its source banner identifies
  the MIT license and CodeX as author.
- The CodeX JavaScript Notification module embedded in Editor.js. Its bundled
  header identifies MIT and CodeX and links to
  `https://github.com/codex-team/js-notifier`.
- The Editor.js keyboard shortcuts library v1.2.0. Its source banner identifies
  the MIT license and Copyright CodeX (https://codex.so).

The MIT license text below is reproduced from the bundled
`@editorjs/attaches@1.3.2` source. The copyright notices above identify the
other MIT-licensed components.

MIT License

Copyright (c) 2019 Editor.js

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### Lodash

`lodash@4.18.1` is MIT-licensed. Its license also waives copyright and related
rights for sample code via CC0. The complete package license follows.

Copyright OpenJS Foundation and other contributors
<https://openjsf.org/>

Based on Underscore.js, copyright Jeremy Ashkenas,
DocumentCloud and Investigative Reporters & Editors <http://underscorejs.org/>

This software consists of voluntary contributions made by many
individuals. For exact contribution history, see the revision history
available at https://github.com/lodash/lodash

The following license applies to all parts of this software except as
documented below:

====

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

====

Copyright and related rights for sample code are waived via CC0. Sample code is
defined as all source code displayed within the prose of the documentation.

CC0: http://creativecommons.org/publicdomain/zero/1.0/

====

Files located in the node_modules and vendor directories are externally
maintained libraries used by this software which have their own licenses; we
recommend you read them, as their terms may differ from the terms above.

## Apache-2.0

`@editorjs/editorjs@2.28.2` is licensed under Apache-2.0.
Copyright © 2015-present CodeX.

The Editor.js bundle also retains the CodeX JavaScript Notification module
header and its source link: https://github.com/codex-team/js-notifier.

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent to
      the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one of
          the following places: within a NOTICE text file distributed as
          part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and do not
          modify the License. You may add Your own attribution notices
          within Derivative Works that You distribute, alongside or as an
          addendum to the NOTICE text from the Work, provided that such
          additional attribution notices cannot be construed as modifying
          the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions for
      use, reproduction, or distribution of Your modifications, or for any
      such Derivative Works as a whole, provided Your use, reproduction,
      and distribution of the Work otherwise complies with the conditions
      stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or agreed
      to in writing, Licensor provides the Work (and each Contributor
      provides its Contributions) on an "AS IS" BASIS, WITHOUT WARRANTIES
      OR CONDITIONS OF ANY KIND, either express or implied, including,
      without limitation, any warranties or conditions of TITLE,
      NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A PARTICULAR
      PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this
      License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   Copyright © 2015-present CodeX

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

## Additional MIT license texts

The bundled Directus utility packages ship the following MIT license text.

MIT License

Copyright 2024 Monospace, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the “Software”), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

The bundled `uuid` packages ship the following MIT license text.

The MIT License (MIT)

Copyright (c) 2010-2020 Robert Kieffer and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
