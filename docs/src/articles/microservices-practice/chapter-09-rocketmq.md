---
title: 消息驱动的微服务 Spring Cloud Alibaba RocketMQ
---

# 消息驱动的微服务 Spring Cloud Alibaba RocketMQ

这一章关注消息驱动在微服务中的应用，包括生产者、消费者、Topic、Tag、异步解耦、削峰填谷、最终一致性以及消息失败处理。

RocketMQ 常用于把强同步调用改成异步事件流。它能降低服务之间的直接耦合，但也会引入消息顺序、重复消费、幂等和补偿等新问题。
