Attribute VB_Name = "ConcluirAvancoAteData"
Option Explicit

'==========================================================================================
' CONCLUIR AVANCO ATE UMA DATA LIMITE  -  REV01  (MS Project, projeto ativo)
'
' Regra: tudo o que comecou (ou deveria ter comecado) antes da data limite termina
' antes dela.
'   - Tarefa/marco nao concluido com INICIO < limite e TERMINO <= limite
'       -> % Concluida = 100 (termino real = termino agendado)
'   - Tarefa nao concluida com INICIO < limite e TERMINO > limite
'       -> Termino real = data/hora informada (ex.: 09/12 16:30). O Project recalcula
'          a duracao real e zera a duracao restante.
'   - Tarefa com avanco > 0 mas INICIO >= limite (inicio real no futuro)
'       -> NAO alterada, sai como EXCECAO no log (precisa da data real de inicio).
'
' Nao cria restricoes, nao mexe em resumos, nao altera linha de base nem data de status.
' Ignora tarefas inativas, externas, resumos e linhas em branco.
' Modo SIMULAR so grava o log. Modo APLICAR grava o log e aplica tudo em uma unica
' transacao de desfazer (um Ctrl+Z desfaz tudo). A macro NAO salva o arquivo.
' Log CSV (separador ;) na mesma pasta do .mpp.
'==========================================================================================

Public Sub ConcluirAvancoAteData()
    Dim pj As Project
    Dim t As Task
    Dim sLim As String, sFim As String
    Dim dLim As Date, dFim As Date
    Dim resp As VbMsgBoxResult
    Dim aplicar As Boolean
    Dim linhas As Collection
    Dim nCem As Long, nEncurta As Long, nExc As Long, nMarco As Long
    Dim dIni As Date, dTer As Date
    Dim acao As String, terNovo As String
    Dim pctAntes As Long

    Set pj = ActiveProject
    If pj Is Nothing Then MsgBox "Abra o cronograma primeiro.", vbExclamation: Exit Sub

    sLim = InputBox("Data limite: tudo deve terminar ANTES desta data." & vbCrLf & _
                    "(dd/mm/aaaa)", "Data limite", "10/12/2026")
    If Len(Trim$(sLim)) = 0 Then Exit Sub
    If Not IsDate(sLim) Then MsgBox "Data limite invalida.", vbExclamation: Exit Sub
    dLim = CDate(sLim)

    sFim = InputBox("Termino real a lancar nas atividades cujo termino agendado passa da data limite." & vbCrLf & _
                    "(dd/mm/aaaa hh:mm - deve ser antes da data limite)", "Termino real", _
                    Format$(dLim - 1, "dd/mm/yyyy") & " 16:30")
    If Len(Trim$(sFim)) = 0 Then Exit Sub
    If Not IsDate(sFim) Then MsgBox "Termino real invalido.", vbExclamation: Exit Sub
    dFim = CDate(sFim)
    If dFim >= dLim Then MsgBox "O termino real precisa ser antes da data limite.", vbExclamation: Exit Sub

    resp = MsgBox("Projeto: " & pj.Name & vbCrLf & _
                  "Data limite: " & Format$(dLim, "dd/mm/yyyy hh:nn") & vbCrLf & _
                  "Termino real p/ encurtar: " & Format$(dFim, "dd/mm/yyyy hh:nn") & vbCrLf & vbCrLf & _
                  "SIM = SIMULAR (so gera o log)" & vbCrLf & _
                  "NAO = APLICAR no cronograma" & vbCrLf & _
                  "CANCELAR = sair", vbYesNoCancel + vbQuestion, "Concluir avanco")
    If resp = vbCancel Then Exit Sub
    aplicar = (resp = vbNo)

    Set linhas = New Collection
    linhas.Add "Modo;" & IIf(aplicar, "APLICAR", "SIMULAR") & ";Projeto;" & pj.Name & _
               ";Data limite;" & Format$(dLim, "dd/mm/yyyy hh:nn") & _
               ";Termino real;" & Format$(dFim, "dd/mm/yyyy hh:nn")
    linhas.Add "ID;ID exclusivo;Nome;Marco;% antes;Inicio;Termino agendado;Inicio real;Acao;% depois;Termino real"

    If aplicar Then Application.OpenUndoTransaction "Concluir avanco ate " & Format$(dLim, "dd/mm/yyyy")

    On Error GoTo Falha
    For Each t In pj.Tasks
        If t Is Nothing Then GoTo Proxima
        If t.Summary Or t.ExternalTask Then GoTo Proxima
        If Not t.Active Then GoTo Proxima
        pctAntes = t.PercentComplete
        If pctAntes >= 100 Then GoTo Proxima

        dIni = t.Start
        dTer = t.Finish
        acao = "": terNovo = ""

        If dIni < dLim Then
            If dTer <= dLim Then
                acao = "100% (termino real = termino agendado)"
                terNovo = Format$(dTer, "dd/mm/yyyy hh:nn")
                If t.Milestone Then nMarco = nMarco + 1 Else nCem = nCem + 1
                If aplicar Then t.PercentComplete = 100
            ElseIf dFim > dIni Then
                acao = "100% com termino real informado (duracao real recalculada)"
                terNovo = Format$(dFim, "dd/mm/yyyy hh:nn")
                nEncurta = nEncurta + 1
                If aplicar Then t.ActualFinish = dFim
            Else
                acao = "EXCECAO: inicio depois do termino real informado - nao alterada"
                nExc = nExc + 1
            End If
        ElseIf pctAntes > 0 Then
            acao = "EXCECAO: tem avanco mas inicio (real) >= data limite - informar inicio real - nao alterada"
            nExc = nExc + 1
        End If

        If Len(acao) > 0 Then
            linhas.Add t.ID & ";" & t.UniqueID & ";" & Replace(t.Name, ";", ",") & ";" & _
                       IIf(t.Milestone, "Sim", "Nao") & ";" & pctAntes & ";" & _
                       Format$(dIni, "dd/mm/yyyy hh:nn") & ";" & Format$(dTer, "dd/mm/yyyy hh:nn") & ";" & _
                       TextoData(t.ActualStart) & ";" & acao & ";" & _
                       IIf(Left$(acao, 7) = "EXCECAO", CStr(pctAntes), IIf(aplicar, CStr(t.PercentComplete), "100")) & ";" & terNovo
        End If
Proxima:
    Next t
    On Error GoTo 0

    If aplicar Then
        Application.CloseUndoTransaction
        Application.CalculateProject
    End If

    Dim arq As String
    arq = GravarLog(pj, linhas, aplicar)

    MsgBox IIf(aplicar, "APLICADO", "SIMULACAO") & " - " & pj.Name & vbCrLf & vbCrLf & _
           "Tarefas -> 100%: " & nCem & vbCrLf & _
           "Marcos -> 100%: " & nMarco & vbCrLf & _
           "Tarefas com termino real ajustado: " & nEncurta & vbCrLf & _
           "Excecoes (nao alteradas): " & nExc & vbCrLf & vbCrLf & _
           "Log: " & arq & vbCrLf & _
           IIf(aplicar, vbCrLf & "Confira e salve como nova revisao. Ctrl+Z desfaz tudo.", ""), _
           IIf(nExc > 0, vbExclamation, vbInformation), "Concluir avanco"
    Exit Sub

Falha:
    Dim msg As String
    msg = "Erro " & Err.Number & ": " & Err.Description
    On Error Resume Next
    If Not t Is Nothing Then msg = msg & vbCrLf & "Tarefa " & t.ID & " - " & t.Name
    On Error GoTo 0
    If aplicar Then Application.CloseUndoTransaction
    MsgBox msg & vbCrLf & vbCrLf & IIf(aplicar, "Use Ctrl+Z para desfazer o que ja foi aplicado.", ""), vbCritical
End Sub

Private Function TextoData(v As Variant) As String
    If IsDate(v) Then TextoData = Format$(CDate(v), "dd/mm/yyyy hh:nn") Else TextoData = "ND"
End Function

Private Function GravarLog(pj As Project, linhas As Collection, aplicar As Boolean) As String
    Dim pasta As String, arq As String, f As Integer, i As Long
    pasta = pj.Path
    If Len(pasta) = 0 Then pasta = Environ$("TEMP")
    arq = pasta & "\LOG_CONCLUIR_AVANCO_" & IIf(aplicar, "APLICADO_", "SIMULACAO_") & _
          Format$(Now, "yyyymmdd_hhnnss") & ".csv"
    f = FreeFile
    Open arq For Output As #f
    For i = 1 To linhas.Count
        Print #f, linhas(i)
    Next i
    Close #f
    GravarLog = arq
End Function
