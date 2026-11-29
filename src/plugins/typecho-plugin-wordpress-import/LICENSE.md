MIT License

Copyright (c) 2026 怸歪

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

---

## MIT 许可证中文说明

**版权声明：** Copyright (c) 2026 怸歪

本插件根据 MIT 许可证授权。任何获得本软件及相关文档副本的人，均可免费使用、复制、修改、合并、发布、分发、再授权及/或销售本软件的副本，并允许向其提供本软件的人行使上述权利，但须遵守以下条件：

在本软件的所有副本或实质性部分中，必须包含上述版权声明和本许可声明。

本软件按“原样”提供，不附带任何明示或默示的保证，包括但不限于适销性、特定用途适用性及非侵权保证。在任何情况下，作者或版权持有人均不对因软件或软件使用而产生的任何索赔、损害或其他责任承担责任，无论该责任源于合同、侵权或其他原因。

**中文说明仅供理解参考；如中文译文与上方英文 MIT 许可证原文存在差异，以英文原文为准。**

## 插件内部实现说明

本插件的 `wordpress.ts` 是插件自身目录中的内部实现模块，并非从某个外部上游项目引用的独立文件。它负责解析 WordPress WXR XML 数据、定义导入数据结构，并构建 Typecho 数据库迁移所需的数据集和 SQL 语句。

插件的 `service.ts` 调用该模块提供的解析与迁移构建函数，完成预览、数据整理和导入流程。因此，`wordpress.ts` 属于本插件自身实现的一部分，其授权范围遵循本文件上方声明的 MIT 许可证。

## 第三方依赖说明

本插件使用以下第三方依赖：

- **fast-xml-parser**：用于解析 WordPress WXR XML 文件。
- 项目地址：https://github.com/NaturalIntelligence/fast-xml-parser
- 本插件声明的依赖版本范围：`^5.10.1`
- 许可证：MIT License

fast-xml-parser 是独立的第三方项目，其版权及 MIT 许可证归其相应权利人所有。本插件对自身代码的 MIT 授权，不改变该依赖自身的版权和许可证要求。分发包含该依赖的版本时，应同时遵守其上游许可证及版权声明。

---
