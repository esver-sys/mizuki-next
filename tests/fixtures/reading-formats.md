# 超长标题：Markdown 阅读格式回归样例——中文标题、LongUnbrokenHeading0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ 与多种内容的完整展示

普通段落包含一个长链接：https://example.com/very/long/path/without/shortening/0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ，以及长行内代码 `learn:application:tenant:resource:0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ`。

## 列表与引用

1. 有序列表第一项。
2. 第二项含嵌套列表：
   - 子项 A。
   - 子项 B。

> 引用中的内容不能遮挡正文，也应能完整换行。

## 宽表格

| 键                                                                     | 数据类型 | 操作  | 用途                     | 返回值     | 复杂度 | 限制               | 排查建议            |
| ---------------------------------------------------------------------- | -------- | ----- | ------------------------ | ---------- | ------ | ------------------ | ------------------- |
| learn:application:tenant:resource:0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ | String   | GET   | 完整读取，不能省略任何列 | nil 或值   | O(1)   | 需要处理缓存失效   | 检查 TTL 与命令错误 |
| learn:application:tenant:another-resource                              | Hash     | HMGET | 只读需要的字段           | 字段值数组 | O(N)   | 字段不存在返回 nil | 检查类型与字段名    |

## 长代码

```text
line 01: 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ
line 02
line 03
line 04
line 05
line 06
line 07
line 08
line 09
line 10
line 11
line 12
line 13
line 14
line 15
line 16
line 17
line 18
line 19
line 20
line 21
line 22: 最后一行必须完整显示。
```

## 图片、公式与图表

![本地图片样例](/assets/images/avatar.webp)

$$
\text{命中率} = \frac{\text{hits}}{\text{hits} + \text{misses}} \qquad \sum_{i=1}^{100} x_i
$$

```mermaid
flowchart LR
  A[客户端] --> B[缓存]
  B --> C[数据库]
```

```plantuml
@startuml
Alice -> Redis: GET
Redis --> Alice: value
@enduml
```

<iframe title="本地嵌入样例" src="about:blank" width="1800" height="200"></iframe>
